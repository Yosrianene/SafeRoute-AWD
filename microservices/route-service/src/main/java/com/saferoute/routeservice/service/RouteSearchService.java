package com.saferoute.routeservice.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.saferoute.routeservice.config.RiskZoneClient;
import com.saferoute.routeservice.config.RiskZoneClient.Zone;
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
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Route search (MS3): builds a direct route and two detours between a departure and an arrival,
 * scores each one with the risk zones of MS5 and recommends the safest.
 *
 * <p>Safety score = 100 - score (0..100) of the most dangerous zone crossed; 100 if no zone is crossed.
 * If MS5 does not answer, the request fails with 503: no score is invented.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class RouteSearchService {

    private static final double AVERAGE_SPEED_KMH = 50.0;
    /** Sideways offset of the detour point, as a fraction of the direct segment. */
    private static final double DETOUR_FACTOR = 0.2;

    private final RiskZoneClient riskZones;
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
    public Mono<SearchRouteResponse> search(String userId, SearchRouteRequest request) {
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

                    return itineraryService.create(itinerary, userId)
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

    // ── Options building (also used by SafeRouteService.analyse) ──────────────────────────────────────────────────────
    /** The direct route first, then the two detours. */
    Mono<List<RouteOptionResponse>> buildOptions(double fLat, double fLng, double tLat, double tLng) {
        return riskZones.zones()
                .map(zones -> candidates(fLat, fLng, tLat, tLng).stream().map(c -> score(c, zones)).toList())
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

    private static Scored score(Candidate candidate, List<Zone> zones) {
        return new Scored(candidate, 100 - worstZoneCrossed(candidate.points(), zones));
    }

    private static int worstZoneCrossed(List<double[]> route, List<Zone> zones) {
        return zones.stream().filter(z -> crosses(route, z)).mapToInt(Zone::riskScore).max().orElse(0);
    }

    private static boolean crosses(List<double[]> route, Zone zone) {
        double[] center = {zone.latitude(), zone.longitude()};
        for (int i = 1; i < route.size(); i++) {
            if (GeoUtils.distanceToSegmentM(center, route.get(i - 1), route.get(i)) <= zone.radiusMeters()) {
                return true;
            }
        }
        return false;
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
