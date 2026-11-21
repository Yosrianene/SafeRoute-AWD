package com.saferoute.routeservice.service;

import com.saferoute.routeservice.dto.ItineraryRequest;
import com.saferoute.routeservice.dto.ItineraryResponse;
import com.saferoute.routeservice.entity.Itinerary;
import com.saferoute.routeservice.exception.ResourceNotFoundException;
import com.saferoute.routeservice.repository.ItineraryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;

/**
 * Business logic for managing {@link Itinerary} entities.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class ItineraryService {

    private final ItineraryRepository itineraryRepository;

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

        return itineraryRepository.save(entity)
                .map(this::toResponse)
                .doOnSuccess(r -> log.info("Created itinerary id={} for userId={}", r.getId(), r.getUserId()));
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
    public Mono<Void> delete(Long id) {
        return itineraryRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Itinerary", id)))
                .flatMap(itineraryRepository::delete)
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

    // ── Haversine formula ─────────────────────────────────────────────────────
    /**
     * Calculates the great-circle distance between two points (in kilometres).
     */
    private double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371.0; // Earth radius in km
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return Math.round(R * c * 100.0) / 100.0; // round to 2 decimal places
    }
}
