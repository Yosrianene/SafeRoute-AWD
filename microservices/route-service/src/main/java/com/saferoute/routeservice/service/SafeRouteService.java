package com.saferoute.routeservice.service;

import com.saferoute.routeservice.util.CurrentUser;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.saferoute.routeservice.dto.RouteOptionResponse;
import com.saferoute.routeservice.dto.SafeRouteResponse;
import com.saferoute.routeservice.entity.SafeRoute;
import com.saferoute.routeservice.exception.ResourceNotFoundException;
import com.saferoute.routeservice.repository.SafeRouteRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

/**
 * Business logic for analysing route safety and managing safe-route records.
 *
 * <p>The score and the alternatives come from the risk zones of MS5 (see {@link RouteSearchService}).
 */
@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class SafeRouteService {

    private final SafeRouteRepository safeRouteRepository;
    private final ItineraryService itineraryService;
    private final ObjectMapper objectMapper;
    private final RouteSearchService routeSearchService;

    // ── Analyse / create or refresh a safe-route record ───────────────────────
    public Mono<SafeRouteResponse> analyse(Long itineraryId, CurrentUser user) {
        return itineraryService.findOwned(itineraryId, user)
                .flatMap(itinerary -> {
                    // Trajet direct et detours, notes avec les zones a risque de MS5
                    return routeSearchService.buildOptions(itinerary.getStartLat(), itinerary.getStartLng(),
                                    itinerary.getEndLat(), itinerary.getEndLng())
                            .flatMap(options -> {
                                RouteOptionResponse direct = options.get(0);
                                String altsJson = toJson(options.stream().skip(1).map(SafeRouteService::describe).toList());

                                // Upsert: replace existing analysis if one already exists
                                return safeRouteRepository.findByItineraryId(itineraryId)
                                        .defaultIfEmpty(SafeRoute.builder().itineraryId(itineraryId).build())
                                        .flatMap(sr -> {
                                            sr.setSafetyScore(direct.getSafetyScore());
                                            sr.setRiskLevel(direct.getRiskLevel());
                                            sr.setAlternativeRoutes(altsJson);
                                            sr.setAnalyzedAt(LocalDateTime.now());
                                            return safeRouteRepository.save(sr);
                                        });
                            });
                })
                .map(this::toResponse)
                .doOnSuccess(r -> log.info("SafeRoute analysis done for itineraryId={} score={}",
                        r.getItineraryId(), r.getSafetyScore()));
    }

    // ── Get existing analysis ─────────────────────────────────────────────────
    public Mono<SafeRouteResponse> findByItineraryId(Long itineraryId, CurrentUser user) {
        return itineraryService.findOwned(itineraryId, user)
                .flatMap(it -> safeRouteRepository.findByItineraryId(itineraryId))
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "SafeRoute analysis not found for itineraryId=" + itineraryId
                        + ". Please call POST /api/routes/safe/analyse/" + itineraryId + " first.")))
                .map(this::toResponse);
    }

    // ── Get by ID ─────────────────────────────────────────────────────────────
    public Mono<SafeRouteResponse> findById(Long id, CurrentUser user) {
        return safeRouteRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("SafeRoute", id)))
                .flatMap(sr -> itineraryService.findOwned(sr.getItineraryId(), user).thenReturn(sr))
                .map(this::toResponse);
    }

    // ── List all ──────────────────────────────────────────────────────────────
    public Flux<SafeRouteResponse> findAll() {
        return safeRouteRepository.findAll().map(this::toResponse);
    }

    // ── Delete ────────────────────────────────────────────────────────────────
    public Mono<Void> deleteByItineraryId(Long itineraryId, CurrentUser user) {
        return itineraryService.findOwned(itineraryId, user)
                .flatMap(it -> safeRouteRepository.deleteByItineraryId(itineraryId))
                .doOnSuccess(v -> log.info("Deleted SafeRoute for itineraryId={}", itineraryId));
    }

    // ── Algorithm helpers ─────────────────────────────────────────────────────

    private static String describe(RouteOptionResponse o) {
        return o.getLabel() + " : " + o.getDistanceKm() + " km, " + o.getDurationMinutes()
                + " min, sécurité " + o.getSafetyScore() + "/100";
    }

    private String toJson(List<String> list) {
        try {
            return objectMapper.writeValueAsString(list);
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize alternatives to JSON", e);
            return "[]";
        }
    }

    private List<String> fromJson(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (JsonProcessingException e) {
            log.warn("Failed to deserialize alternatives from JSON", e);
            return Collections.emptyList();
        }
    }

    // ── Mapping ───────────────────────────────────────────────────────────────
    private SafeRouteResponse toResponse(SafeRoute e) {
        return SafeRouteResponse.builder()
                .id(e.getId())
                .itineraryId(e.getItineraryId())
                .safetyScore(e.getSafetyScore())
                .riskLevel(e.getRiskLevel())
                .alternativeRoutes(fromJson(e.getAlternativeRoutes()))
                .analyzedAt(e.getAnalyzedAt())
                .build();
    }
}
