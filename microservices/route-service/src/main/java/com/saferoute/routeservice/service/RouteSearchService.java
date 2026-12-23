package com.saferoute.routeservice.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.saferoute.routeservice.dto.ItineraryRequest;
import com.saferoute.routeservice.dto.RouteOptionResponse;
import com.saferoute.routeservice.dto.SafeRouteSuggestionResponse;
import com.saferoute.routeservice.dto.SearchRouteRequest;
import com.saferoute.routeservice.dto.SearchRouteResponse;
import com.saferoute.routeservice.entity.RiskLevel;
import com.saferoute.routeservice.entity.SafeRoute;
import com.saferoute.routeservice.repository.SafeRouteRepository;
import com.saferoute.routeservice.util.GeoUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Route search (MS3): builds a direct route and two detours between a departure and an arrival,
 * scores each one with the local {@link RiskEstimator} and recommends the safest.
 *
 * <p>Safety score = 100 - average risk (0..100) of 5 points sampled along the route.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class RouteSearchService {

    private static final double AVERAGE_SPEED_KMH = 50.0;
    /** Sideways offset of the detour point, as a fraction of the direct segment. */
    private static final double DETOUR_FACTOR = 0.2;

    private final RiskEstimator riskEstimator;
    private final ItineraryService itineraryService;
    private final SafeRouteRepository safeRouteRepository;
    private final ObjectMapper objectMapper;

    private record Candidate(String label, double distanceKm, List<double[]> points) {
    }

    private record Scored(Candidate candidate, int safetyScore) {
    }

    // ── GET /api/routes/safe?from=&to= ────────────────────────────────────────
    public Mono<SafeRouteSuggestionResponse> suggest(double fromLat, double fromLng,
                                                     double toLat, double toLng) {
        ensureDifferentPoints(fromLat, fromLng, toLat, toLng);
        return buildOptions(fromLat, fromLng, toLat, toLng)
                .map(options -> SafeRouteSuggestionResponse.builder()
                        .from(fromLat + "," + fromLng)
                        .to(toLat + "," + toLng)
                        .recommended(options.stream().filter(RouteOptionResponse::isRecommended)
                                .findFirst().orElse(options.get(0)))
                        .options(options)
                        .build());
    }

    // ── POST /api/routes/search ───────────────────────────────────────────────
    public Mono<SearchRouteResponse> search(Long userId, SearchRouteRequest request) {
        ensureDifferentPoints(request.getStartLat(), request.getStartLng(),
                request.getEndLat(), request.getEndLng());
        GeoUtils.checkRange(request.getStartLat(), request.getStartLng(), "start");
        GeoUtils.checkRange(request.getEndLat(), request.getEndLng(), "end");

        String start = valueOrDefault(request.getStartLocation(),
                request.getStartLat() + "," + request.getStartLng());
        String end = valueOrDefault(request.getEndLocation(),
                request.getEndLat() + "," + request.getEndLng());
        String name = valueOrDefault(request.getName(), start + " → " + end);

        return buildOptions(request.getStartLat(), request.getStartLng(),
                request.getEndLat(), request.getEndLng())
                .flatMap(options -> {
                    RouteOptionResponse best = options.stream()
                            .filter(RouteOptionResponse::isRecommended)
                            .findFirst().orElse(options.get(0));

                    ItineraryRequest itinerary = ItineraryRequest.builder()
                            .userId(userId)
                            .name(name)
                            .startLocation(start)
                            .endLocation(end)
                            .startLat(request.getStartLat())
                            .startLng(request.getStartLng())
                            .endLat(request.getEndLat())
                            .endLng(request.getEndLng())
                            .distance(best.getDistanceKm())
                            .duration(best.getDurationMinutes())
                            .build();

                    return itineraryService.create(itinerary)
                            .flatMap(saved -> safeRouteRepository.findByItineraryId(saved.getId())
                                    .defaultIfEmpty(SafeRoute.builder().itineraryId(saved.getId()).build())
                                    .flatMap(sr -> {
                                        sr.setSafetyScore(best.getSafetyScore());
                                        sr.setRiskLevel(best.getRiskLevel());
                                        sr.setAlternativeRoutes(toJson(options.stream()
                                                .map(RouteOptionResponse::getLabel).toList()));
                                        sr.setAnalyzedAt(LocalDateTime.now());
                                        return safeRouteRepository.save(sr);
                                    })
                                    .thenReturn(SearchRouteResponse.builder()
                                            .itinerary(saved)
                                            .safetyScore(best.getSafetyScore())
                                            .riskLevel(best.getRiskLevel())
                                            .options(options)
                                            .build()));
                })
                .doOnSuccess(r -> log.info("Route search saved: itineraryId={} userId={} score={}",
                        r.getItinerary().getId(), userId, r.getSafetyScore()));
    }

    // ── Score of the direct route (used by SafeRouteService.analyse) ──────────
    public Mono<Integer> scoreDirect(double fLat, double fLng, double tLat, double tLng) {
        double[] start = {fLat, fLng};
        double[] end = {tLat, tLng};
        double[] mid = middle(start, end);
        Candidate direct = new Candidate("direct", GeoUtils.haversineKm(fLat, fLng, tLat, tLng),
                List.of(start, middle(start, mid), mid, middle(mid, end), end));
        return score(direct).map(Scored::safetyScore);
    }

    // ── Options building ──────────────────────────────────────────────────────
    private Mono<List<RouteOptionResponse>> buildOptions(double fLat, double fLng, double tLat, double tLng) {
        return Flux.fromIterable(candidates(fLat, fLng, tLat, tLng))
                .concatMap(this::score)
                .collectList()
                .map(this::toOptions);
    }

    private List<Candidate> candidates(double fLat, double fLng, double tLat, double tLng) {
        double dLat = tLat - fLat;
        double dLng = tLng - fLng;
        double[] start = {fLat, fLng};
        double[] end = {tLat, tLng};
        double[] mid = middle(start, end);
        double[] viaA = {mid[0] - DETOUR_FACTOR * dLng, mid[1] + DETOUR_FACTOR * dLat};
        double[] viaB = {mid[0] + DETOUR_FACTOR * dLng, mid[1] - DETOUR_FACTOR * dLat};

        List<Candidate> list = new ArrayList<>();
        list.add(new Candidate("Itinéraire direct",
                GeoUtils.haversineKm(fLat, fLng, tLat, tLng),
                List.of(start, middle(start, mid), mid, middle(mid, end), end)));
        list.add(detour("Alternative A", start, viaA, end));
        list.add(detour("Alternative B", start, viaB, end));
        return list;
    }

    private Candidate detour(String label, double[] start, double[] via, double[] end) {
        double distance = GeoUtils.haversineKm(start[0], start[1], via[0], via[1])
                + GeoUtils.haversineKm(via[0], via[1], end[0], end[1]);
        return new Candidate(label, distance,
                List.of(start, middle(start, via), via, middle(via, end), end));
    }

    private Mono<Scored> score(Candidate candidate) {
        return Flux.fromIterable(candidate.points())
                .map(p -> riskEstimator.riskAt(p[0], p[1]))
                .collectList()
                .map(risks -> {
                    double average = risks.stream().mapToInt(Integer::intValue).average().orElse(50);
                    int safety = (int) Math.round(Math.max(0, Math.min(100, 100 - average)));
                    return new Scored(candidate, safety);
                });
    }

    private List<RouteOptionResponse> toOptions(List<Scored> scored) {
        Scored best = scored.stream()
                .max(Comparator.comparingInt((Scored s) -> s.safetyScore())
                        .thenComparingDouble((Scored s) -> -s.candidate().distanceKm()))
                .orElseThrow();

        return scored.stream()
                .map(s -> RouteOptionResponse.builder()
                        .label(s.candidate().label())
                        .distanceKm(Math.round(s.candidate().distanceKm() * 100.0) / 100.0)
                        .durationMinutes((int) Math.ceil(s.candidate().distanceKm() / AVERAGE_SPEED_KMH * 60))
                        .safetyScore(s.safetyScore())
                        .riskLevel(RiskLevel.fromSafetyScore(s.safetyScore()).name())
                        .recommended(s == best)
                        .build())
                .toList();
    }

    // ── Helpers ───────────────────────────────────────────────────────────────
    private static double[] middle(double[] a, double[] b) {
        return new double[]{(a[0] + b[0]) / 2, (a[1] + b[1]) / 2};
    }

    private static void ensureDifferentPoints(double fLat, double fLng, double tLat, double tLng) {
        if (fLat == tLat && fLng == tLng) {
            throw new IllegalArgumentException("Departure and arrival must be different");
        }
    }

    private static String valueOrDefault(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    private String toJson(List<String> list) {
        try {
            return objectMapper.writeValueAsString(list);
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize alternatives to JSON", e);
            return "[]";
        }
    }
}
