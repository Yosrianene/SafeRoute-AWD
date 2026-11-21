package com.saferoute.routeservice.service;

import com.saferoute.routeservice.dto.RouteHistoryRequest;
import com.saferoute.routeservice.dto.RouteHistoryResponse;
import com.saferoute.routeservice.entity.RouteHistory;
import com.saferoute.routeservice.exception.ResourceNotFoundException;
import com.saferoute.routeservice.repository.ItineraryRepository;
import com.saferoute.routeservice.repository.RouteHistoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;

/**
 * Business logic for recording and querying route travel history.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class RouteHistoryService {

    private final RouteHistoryRepository routeHistoryRepository;
    private final ItineraryRepository itineraryRepository;

    // ── Record a new history entry ────────────────────────────────────────────
    public Mono<RouteHistoryResponse> record(RouteHistoryRequest request) {
        // Verify itinerary exists
        return itineraryRepository.findById(request.getItineraryId())
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Itinerary", request.getItineraryId())))
                .flatMap(itinerary -> {
                    LocalDateTime traveledAt = request.getTraveledAt() != null
                            ? request.getTraveledAt()
                            : LocalDateTime.now();

                    RouteHistory entity = RouteHistory.builder()
                            .userId(request.getUserId())
                            .itineraryId(request.getItineraryId())
                            .traveledAt(traveledAt)
                            .durationMinutes(request.getDurationMinutes() != null
                                    ? request.getDurationMinutes()
                                    : itinerary.getDuration())
                            .build();

                    return routeHistoryRepository.save(entity);
                })
                .map(this::toResponse)
                .doOnSuccess(r -> log.info("Recorded history id={} for userId={}", r.getId(), r.getUserId()));
    }

    // ── Get history by user ───────────────────────────────────────────────────
    public Flux<RouteHistoryResponse> findByUserId(Long userId) {
        return routeHistoryRepository.findByUserIdOrderByTraveledAtDesc(userId).map(this::toResponse);
    }

    // ── Get a single history entry ────────────────────────────────────────────
    public Mono<RouteHistoryResponse> findById(Long id) {
        return routeHistoryRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("RouteHistory", id)))
                .map(this::toResponse);
    }

    // ── Get history by itinerary ──────────────────────────────────────────────
    public Flux<RouteHistoryResponse> findByItineraryId(Long itineraryId) {
        return routeHistoryRepository.findByItineraryId(itineraryId).map(this::toResponse);
    }

    // ── Delete a history entry ────────────────────────────────────────────────
    public Mono<Void> delete(Long id) {
        return routeHistoryRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("RouteHistory", id)))
                .flatMap(routeHistoryRepository::delete)
                .doOnSuccess(v -> log.info("Deleted history id={}", id));
    }

    // ── Mapping ───────────────────────────────────────────────────────────────
    private RouteHistoryResponse toResponse(RouteHistory e) {
        return RouteHistoryResponse.builder()
                .id(e.getId())
                .userId(e.getUserId())
                .itineraryId(e.getItineraryId())
                .traveledAt(e.getTraveledAt())
                .durationMinutes(e.getDurationMinutes())
                .build();
    }
}
