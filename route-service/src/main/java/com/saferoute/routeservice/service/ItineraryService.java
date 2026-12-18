package com.saferoute.routeservice.service;

import com.saferoute.routeservice.dto.DeviationCheckRequest;
import com.saferoute.routeservice.dto.DeviationCheckResponse;
import com.saferoute.routeservice.dto.EcoImpactResponse;
import com.saferoute.routeservice.dto.ItineraryRequest;
import com.saferoute.routeservice.dto.ItineraryResponse;
import com.saferoute.routeservice.entity.Itinerary;
import com.saferoute.routeservice.exception.ResourceNotFoundException;
import com.saferoute.routeservice.repository.FavoriteRepository;
import com.saferoute.routeservice.repository.ItineraryRepository;
import com.saferoute.routeservice.repository.RouteHistoryRepository;
import com.saferoute.routeservice.repository.SafeRouteRepository;
import com.saferoute.routeservice.util.GeoUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Business logic for managing {@link Itinerary} entities.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class ItineraryService {

    private final ItineraryRepository itineraryRepository;
    private final SafeRouteRepository safeRouteRepository;
    private final FavoriteRepository favoriteRepository;
    private final RouteHistoryRepository routeHistoryRepository;

    // ── Create ────────────────────────────────────────────────────────────────
    public Mono<ItineraryResponse> create(ItineraryRequest request) {
        LocalDateTime now = LocalDateTime.now();

        // If distance is not provided, calculate straight-line distance (Haversine)
        double distance = request.getDistance() != null
                ? request.getDistance()
                : haversineKm(request.getStartLat(), request.getStartLng(),
                              request.getEndLat(),   request.getEndLng());

        // If duration is not provided, estimate at 60 km/h average speed
        int duration = request.getDuration() != null
                ? request.getDuration()
                : (int) Math.ceil((distance / 60.0) * 60);

        Itinerary entity = Itinerary.builder()
                .userId(request.getUserId())
                .name(request.getName())
                .startLocation(request.getStartLocation())
                .endLocation(request.getEndLocation())
                .startLat(request.getStartLat())
                .startLng(request.getStartLng())
                .endLat(request.getEndLat())
                .endLng(request.getEndLng())
                .distance(distance)
                .duration(duration)
                .createdAt(now)
                .updatedAt(now)
                .build();

        // Meme utilisateur + meme depart/arrivee : on met a jour le trajet existant au lieu de creer un doublon
        return itineraryRepository.findByUserId(request.getUserId())
                .filter(existing -> sameTrip(existing, request))
                .next()
                .flatMap(existing -> {
                    existing.setDistance(distance);
                    existing.setDuration(duration);
                    existing.setUpdatedAt(now);
                    return itineraryRepository.save(existing);
                })
                .switchIfEmpty(Mono.defer(() -> itineraryRepository.save(entity)))
                .map(this::toResponse)
                .doOnSuccess(r -> log.info("Saved itinerary id={} for userId={}", r.getId(), r.getUserId()));
    }

    private static boolean sameTrip(Itinerary existing, ItineraryRequest request) {
        return near(existing.getStartLat(), request.getStartLat())
                && near(existing.getStartLng(), request.getStartLng())
                && near(existing.getEndLat(), request.getEndLat())
                && near(existing.getEndLng(), request.getEndLng());
    }

    private static boolean near(Double a, Double b) {
        return a != null && b != null && Math.abs(a - b) < 1e-4;
    }

    // ── Read all ──────────────────────────────────────────────────────────────
    public Flux<ItineraryResponse> findAll() {
        return itineraryRepository.findAll().map(this::toResponse);
    }

    // ── Read by ID ────────────────────────────────────────────────────────────
    public Mono<ItineraryResponse> findById(Long id) {
        return itineraryRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Itinerary", id)))
                .map(this::toResponse);
    }

    // ── Read by userId ────────────────────────────────────────────────────────
    public Flux<ItineraryResponse> findByUserId(Long userId) {
        return itineraryRepository.findByUserId(userId).map(this::toResponse);
    }

    // ── Update ────────────────────────────────────────────────────────────────
    public Mono<ItineraryResponse> update(Long id, ItineraryRequest request) {
        return itineraryRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Itinerary", id)))
                .flatMap(existing -> {
                    double distance = request.getDistance() != null
                            ? request.getDistance()
                            : haversineKm(request.getStartLat(), request.getStartLng(),
                                          request.getEndLat(),   request.getEndLng());

                    int duration = request.getDuration() != null
                            ? request.getDuration()
                            : (int) Math.ceil((distance / 60.0) * 60);

                    existing.setUserId(request.getUserId());
                    existing.setName(request.getName());
                    existing.setStartLocation(request.getStartLocation());
                    existing.setEndLocation(request.getEndLocation());
                    existing.setStartLat(request.getStartLat());
                    existing.setStartLng(request.getStartLng());
                    existing.setEndLat(request.getEndLat());
                    existing.setEndLng(request.getEndLng());
                    existing.setDistance(distance);
                    existing.setDuration(duration);
                    existing.setUpdatedAt(LocalDateTime.now());
                    return itineraryRepository.save(existing);
                })
                .map(this::toResponse)
                .doOnSuccess(r -> log.info("Updated itinerary id={}", r.getId()));
    }

    // ── Delete ────────────────────────────────────────────────────────────────
    @Transactional
    public Mono<Void> delete(Long id) {
        return itineraryRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Itinerary", id)))
                .flatMap(itinerary ->
                        Mono.when(
                                safeRouteRepository.deleteByItineraryId(id).onErrorResume(e -> Mono.empty()),
                                favoriteRepository.deleteByItineraryId(id).onErrorResume(e -> Mono.empty()),
                                routeHistoryRepository.deleteByItineraryId(id).onErrorResume(e -> Mono.empty())
                        ).then(itineraryRepository.delete(itinerary))
                )
                .doOnSuccess(v -> log.info("Deleted itinerary id={}", id));
    }

    // ── Mapping ───────────────────────────────────────────────────────────────
    public ItineraryResponse toResponse(Itinerary e) {
        return ItineraryResponse.builder()
                .id(e.getId())
                .userId(e.getUserId())
                .name(e.getName())
                .startLocation(e.getStartLocation())
                .endLocation(e.getEndLocation())
                .startLat(e.getStartLat())
                .startLng(e.getStartLng())
                .endLat(e.getEndLat())
                .endLng(e.getEndLng())
                .distance(e.getDistance())
                .duration(e.getDuration())
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    // ── Haversine formula (delegated to GeoUtils) ─────────────────────────────
    private double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        return Math.round(GeoUtils.haversineKm(lat1, lon1, lat2, lon2) * 100.0) / 100.0;
    }

    // ── Eco-mobility & cost estimation ────────────────────────────────────────
    public Mono<EcoImpactResponse> calculateEcoImpact(Long id, String mode) {
        String normalizedMode = (mode == null || mode.isBlank()) ? "DRIVING" : mode.trim().toUpperCase();
        return itineraryRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Itinerary", id)))
                .map(it -> {
                    double km = it.getDistance() != null ? it.getDistance() : 0.0;
                    double fuelPer100Km;
                    double co2KgPerKm;
                    int caloriesPerKm = 0;

                    switch (normalizedMode) {
                        case "MOTORCYCLE":
                            fuelPer100Km = 3.2;
                            co2KgPerKm = 0.075;
                            break;
                        case "TRANSIT":
                            fuelPer100Km = 2.0;
                            co2KgPerKm = 0.045;
                            break;
                        case "WALKING":
                            fuelPer100Km = 0.0;
                            co2KgPerKm = 0.0;
                            caloriesPerKm = 62;
                            break;
                        case "BICYCLING":
                            fuelPer100Km = 0.0;
                            co2KgPerKm = 0.0;
                            caloriesPerKm = 35;
                            break;
                        default:
                            fuelPer100Km = 6.8;
                            co2KgPerKm = 0.165;
                            break;
                    }

                    double fuelLiters = Math.round((km * fuelPer100Km / 100.0) * 100.0) / 100.0;
                    double costTnd = Math.round((fuelLiters * 2.525) * 100.0) / 100.0;
                    double co2Kg = Math.round((km * co2KgPerKm) * 100.0) / 100.0;
                    double baselineCarCo2 = km * 0.165;
                    double co2SavedKg = Math.max(0.0, Math.round((baselineCarCo2 - co2Kg) * 100.0) / 100.0);
                    int calories = (int) Math.round(km * caloriesPerKm);

                    String summary = (fuelLiters == 0.0)
                            ? String.format("0 L carburant • %.2f kg CO2 économisés • %d kcal", co2SavedKg, calories)
                            : String.format("%.2f L • ~%.2f TND • %.2f kg CO2", fuelLiters, costTnd, co2Kg);

                    return EcoImpactResponse.builder()
                            .itineraryId(id)
                            .mode(normalizedMode)
                            .distanceKm(km)
                            .fuelLiters(fuelLiters)
                            .estimatedCostTnd(costTnd)
                            .co2Kg(co2Kg)
                            .co2SavedKg(co2SavedKg)
                            .caloriesBurned(calories)
                            .summary(summary)
                            .build();
                });
    }

    // ── GeoJSON Export (RFC 7946) ─────────────────────────────────────────────
    public Mono<Map<String, Object>> exportGeoJson(Long id) {
        return itineraryRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Itinerary", id)))
                .map(it -> {
                    String name = it.getName() != null ? it.getName() : "Trajet #" + it.getId();
                    String startLabel = it.getStartLocation() != null ? it.getStartLocation() : "Départ";
                    String endLabel = it.getEndLocation() != null ? it.getEndLocation() : "Arrivée";
                    double dist = it.getDistance() != null ? it.getDistance() : 0.0;
                    int dur = it.getDuration() != null ? it.getDuration() : 0;
                    double sLat = it.getStartLat() != null ? it.getStartLat() : 0.0;
                    double sLng = it.getStartLng() != null ? it.getStartLng() : 0.0;
                    double eLat = it.getEndLat() != null ? it.getEndLat() : 0.0;
                    double eLng = it.getEndLng() != null ? it.getEndLng() : 0.0;

                    return Map.of(
                            "type", "FeatureCollection",
                            "properties", Map.of(
                                    "itineraryId", it.getId(),
                                    "name", name,
                                    "distanceKm", dist,
                                    "durationMinutes", dur
                            ),
                            "features", List.of(
                                    Map.of(
                                            "type", "Feature",
                                            "properties", Map.of("role", "start", "label", startLabel),
                                            "geometry", Map.of("type", "Point", "coordinates", List.of(sLng, sLat))
                                    ),
                                    Map.of(
                                            "type", "Feature",
                                            "properties", Map.of("role", "end", "label", endLabel),
                                            "geometry", Map.of("type", "Point", "coordinates", List.of(eLng, eLat))
                                    ),
                                    Map.of(
                                            "type", "Feature",
                                            "properties", Map.of("role", "route", "name", name),
                                            "geometry", Map.of("type", "LineString", "coordinates", List.of(
                                                    List.of(sLng, sLat),
                                                    List.of(eLng, eLat)
                                            ))
                                    )
                            )
                    );
                });
    }

    // ── Off-route deviation check ─────────────────────────────────────────────
    public Mono<DeviationCheckResponse> checkDeviation(Long id, DeviationCheckRequest request) {
        double threshold = request.getThresholdMeters() != null && request.getThresholdMeters() > 0
                ? request.getThresholdMeters()
                : 150.0;

        return itineraryRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Itinerary", id)))
                .map(it -> {
                    if (it.getStartLat() == null || it.getStartLng() == null
                            || it.getEndLat() == null || it.getEndLng() == null) {
                        throw new IllegalArgumentException("Itinerary " + id + " does not have valid coordinates.");
                    }
                    double distMeters = pointToSegmentMeters(
                            request.getLat(), request.getLng(),
                            it.getStartLat(), it.getStartLng(),
                            it.getEndLat(), it.getEndLng()
                    );
                    double rounded = Math.round(distMeters * 10.0) / 10.0;
                    boolean deviated = rounded > threshold;
                    String rec = deviated
                            ? "Déviation détectée (" + rounded + " m) : recalcul d'itinéraire recommandé."
                            : "Position conforme à l'itinéraire sécurisé.";

                    return DeviationCheckResponse.builder()
                            .itineraryId(id)
                            .deviated(deviated)
                            .distanceFromRouteMeters(rounded)
                            .thresholdMeters(threshold)
                            .recommendation(rec)
                            .build();
                });
    }

    private double pointToSegmentMeters(double pLat, double pLng,
                                        double aLat, double aLng,
                                        double bLat, double bLng) {
        double cosLat = Math.cos(Math.toRadians((aLat + bLat) / 2.0));
        double metersPerDegLat = 111320.0;
        double metersPerDegLng = 111320.0 * cosLat;

        double px = (pLng - aLng) * metersPerDegLng;
        double py = (pLat - aLat) * metersPerDegLat;
        double bx = (bLng - aLng) * metersPerDegLng;
        double by = (bLat - aLat) * metersPerDegLat;

        double lenSq = bx * bx + by * by;
        if (lenSq == 0.0) {
            return Math.hypot(px, py);
        }
        double t = Math.max(0.0, Math.min(1.0, (px * bx + py * by) / lenSq));
        double projX = t * bx;
        double projY = t * by;
        return Math.hypot(px - projX, py - projY);
    }
}
