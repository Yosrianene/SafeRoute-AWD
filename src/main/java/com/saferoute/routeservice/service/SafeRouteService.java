package com.saferoute.routeservice.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.saferoute.routeservice.dto.SafeRouteResponse;
import com.saferoute.routeservice.entity.SafeRoute;
import com.saferoute.routeservice.exception.ResourceNotFoundException;
import com.saferoute.routeservice.repository.ItineraryRepository;
import com.saferoute.routeservice.repository.SafeRouteRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/**
 * Business logic for analysing route safety and managing safe-route records.
 *
 * <p>The safety score is computed by a mock algorithm based on the itinerary distance:
 * <ul>
 *   <li>Distance &lt; 5 km → score 85-100 (LOW risk)</li>
 *   <li>Distance 5-20 km  → score 55-84  (MEDIUM risk)</li>
 *   <li>Distance &gt; 20 km → score 0-54   (HIGH risk)</li>
 * </ul>
 * In a real implementation this would call an external safety-data API.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class SafeRouteService {

    private final SafeRouteRepository safeRouteRepository;
    private final ItineraryRepository itineraryRepository;
    private final ObjectMapper objectMapper;

    // ── Analyse / create or refresh a safe-route record ───────────────────────
    public Mono<SafeRouteResponse> analyse(Long itineraryId) {
        return itineraryRepository.findById(itineraryId)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Itinerary", itineraryId)))
                .flatMap(itinerary -> {
                    double distance = itinerary.getDistance() != null ? itinerary.getDistance() : 0;

                    int safetyScore    = computeSafetyScore(distance);
                    String riskLevel   = computeRiskLevel(safetyScore);
                    List<String> alts  = generateAlternatives(itinerary.getStartLocation(),
                                                              itinerary.getEndLocation(),
                                                              distance);
                    String altsJson    = toJson(alts);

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
                })
                .map(this::toResponse)
                .doOnSuccess(r -> log.info("SafeRoute analysis done for itineraryId={} score={}",
                        r.getItineraryId(), r.getSafetyScore()));
    }

    // ── Get existing analysis ─────────────────────────────────────────────────
    public Mono<SafeRouteResponse> findByItineraryId(Long itineraryId) {
        return safeRouteRepository.findByItineraryId(itineraryId)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "SafeRoute analysis not found for itineraryId=" + itineraryId
                        + ". Please call POST /api/routes/safe/analyse/" + itineraryId + " first.")))
                .map(this::toResponse);
    }

    // ── Get by ID ─────────────────────────────────────────────────────────────
    public Mono<SafeRouteResponse> findById(Long id) {
        return safeRouteRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("SafeRoute", id)))
                .map(this::toResponse);
    }

    // ── List all ──────────────────────────────────────────────────────────────
    public Flux<SafeRouteResponse> findAll() {
        return safeRouteRepository.findAll().map(this::toResponse);
    }

    // ── Delete ────────────────────────────────────────────────────────────────
    public Mono<Void> deleteByItineraryId(Long itineraryId) {
        return safeRouteRepository.deleteByItineraryId(itineraryId)
                .doOnSuccess(v -> log.info("Deleted SafeRoute for itineraryId={}", itineraryId));
    }

    // ── Algorithm helpers ─────────────────────────────────────────────────────

    /**
     * Mock safety-score algorithm based on route distance.
     * Score range: 0 (dangerous) – 100 (safe).
     */
    private int computeSafetyScore(double distanceKm) {
        if (distanceKm < 5) {
            // Short urban route – generally safer
            return (int) (85 + Math.random() * 15); // 85-100
        } else if (distanceKm < 20) {
            // Medium distance
            return (int) (55 + Math.random() * 29); // 55-83
        } else {
            // Long distance – more exposure to risk
            return (int) (20 + Math.random() * 34); // 20-53
        }
    }

    private String computeRiskLevel(int score) {
        if (score >= 70) return "LOW";
        if (score >= 40) return "MEDIUM";
        return "HIGH";
    }

    private List<String> generateAlternatives(String start, String end, double distance) {
        List<String> alternatives = new ArrayList<>();
        if (distance > 2) {
            alternatives.add("Alternative 1: Take the main highway from " + start + " to " + end
                    + " (faster, more traffic)");
            alternatives.add("Alternative 2: Use the scenic route via city centre (slower, well-lit)");
        }
        if (distance > 10) {
            alternatives.add("Alternative 3: Use public transport from " + start + " to " + end
                    + " (safest option)");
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

    private List<String> fromJson(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return Arrays.asList(objectMapper.readValue(json, String[].class));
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
