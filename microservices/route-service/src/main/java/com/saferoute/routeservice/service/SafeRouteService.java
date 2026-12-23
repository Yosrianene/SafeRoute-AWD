package com.saferoute.routeservice.service;

import com.saferoute.routeservice.util.CurrentUser;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.saferoute.routeservice.dto.SafeRouteResponse;
import com.saferoute.routeservice.entity.RiskLevel;
import com.saferoute.routeservice.entity.SafeRoute;
import com.saferoute.routeservice.exception.ResourceNotFoundException;
import com.saferoute.routeservice.repository.SafeRouteRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Business logic for analysing route safety and managing safe-route records.
 *
 * <p>The safety score is computed locally (see {@link RouteSearchService#scoreDirect}),
 * so the same itinerary always gets the same score.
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
                    double distance = itinerary.getDistance() != null ? itinerary.getDistance() : 0;

                    // Score deterministe calcule localement : meme resultat a chaque appel
                    return routeSearchService.scoreDirect(itinerary.getStartLat(), itinerary.getStartLng(),
                                    itinerary.getEndLat(), itinerary.getEndLng())
                            .flatMap(safetyScore -> {
                                String riskLevel = RiskLevel.fromSafetyScore(safetyScore).name();
                                String altsJson = toJson(generateAlternatives(
                                        itinerary.getStartLocation(), itinerary.getEndLocation(), distance));

                                // Upsert: replace existing analysis if one already exists
                                return safeRouteRepository.findByItineraryId(itineraryId)
                                        .defaultIfEmpty(SafeRoute.builder().itineraryId(itineraryId).build())
                                        .flatMap(sr -> {
                                            sr.setSafetyScore(safetyScore);
                                            sr.setRiskLevel(riskLevel);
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

    private List<String> generateAlternatives(String start, String end, double distance) {
        List<String> alternatives = new ArrayList<>();
        if (distance > 2) {
            alternatives.add("Alternative 1 : axe principal de " + start + " vers " + end
                    + " (plus rapide, plus de circulation)");
            alternatives.add("Alternative 2 : passage par le centre-ville (plus lent, bien éclairé)");
        }
        if (distance > 10) {
            alternatives.add("Alternative 3 : transports en commun de " + start + " vers " + end
                    + " (option la plus sûre)");
        }
        return alternatives;
    }

    private String toJson(List<String> list) {
        try {
            return objectMapper.writeValueAsString(list);
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize alternatives to JSON", e);
            return "[]";
        }
    }

    /** Reads alternatives stored either as ["text", ...] or as [{"name": ..., ...}, ...] (seed data). */
    private List<String> fromJson(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            JsonNode root = objectMapper.readTree(json);
            List<String> result = new ArrayList<>();
            if (root != null && root.isArray()) {
                for (JsonNode node : root) {
                    if (node.isTextual()) {
                        result.add(node.asText());
                    } else if (node.isObject() && node.hasNonNull("name")) {
                        result.add(describe(node));
                    }
                }
            }
            return result;
        } catch (JsonProcessingException e) {
            log.warn("Failed to deserialize alternatives from JSON", e);
            return Collections.emptyList();
        }
    }

    private String describe(JsonNode node) {
        StringBuilder sb = new StringBuilder(node.get("name").asText());
        if (node.hasNonNull("extraDistanceKm")) {
            sb.append(" (+").append(node.get("extraDistanceKm").asText()).append(" km)");
        }
        if (node.hasNonNull("riskLevel")) {
            sb.append(" - risque ").append(node.get("riskLevel").asText());
        }
        return sb.toString();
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
