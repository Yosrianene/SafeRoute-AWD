package com.saferoute.routeservice.service;

import com.saferoute.routeservice.util.CurrentUser;
import com.saferoute.routeservice.dto.RouteHistoryRequest;
import com.saferoute.routeservice.dto.RouteHistoryResponse;
import com.saferoute.routeservice.dto.RouteStatsResponse;
import com.saferoute.routeservice.entity.Itinerary;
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
import java.util.HashMap;
import java.util.List;
import java.util.Map;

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
    private final ItineraryService itineraryService;

    // ── Record a new history entry ────────────────────────────────────────────
    public Mono<RouteHistoryResponse> record(RouteHistoryRequest request, CurrentUser user) {
        // Verify itinerary exists
        return itineraryService.findOwned(request.getItineraryId(), user)
                .flatMap(itinerary -> {
                    LocalDateTime traveledAt = request.getTraveledAt() != null
                            ? request.getTraveledAt()
                            : LocalDateTime.now();

                    RouteHistory entity = RouteHistory.builder()
                            .userId(user.id())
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
    public Flux<RouteHistoryResponse> findByUserId(String userId) {
        return routeHistoryRepository.findByUserIdOrderByTraveledAtDesc(userId).map(this::toResponse);
    }

    // ── Get a single history entry ────────────────────────────────────────────
    public Mono<RouteHistoryResponse> findById(Long id, CurrentUser user) {
        return findOwned(id, user)
                .map(this::toResponse);
    }

    // ── Get history by itinerary ──────────────────────────────────────────────
    public Flux<RouteHistoryResponse> findByItineraryId(Long itineraryId, CurrentUser user) {
        return itineraryService.findOwned(itineraryId, user)
                .flatMapMany(it -> routeHistoryRepository.findByItineraryId(itineraryId)).map(this::toResponse);
    }

    // ── Delete a history entry ────────────────────────────────────────────────
    public Mono<Void> delete(Long id, CurrentUser user) {
        return findOwned(id, user)
                .flatMap(routeHistoryRepository::delete)
                .doOnSuccess(v -> log.info("Deleted history id={}", id));
    }

    // ── Clear all history for a user ──────────────────────────────────────────
    public Mono<Void> clearByUserId(String userId) {
        return routeHistoryRepository.deleteByUserId(userId)
                .doOnSuccess(v -> log.info("Cleared all route history for userId={}", userId));
    }

    // ── Aggregated statistics for a user ──────────────────────────────────────
    public Mono<RouteStatsResponse> getUserStats(String userId) {
        Mono<Map<Long, Itinerary>> itinerariesMapMono = itineraryRepository.findByUserId(userId)
                .collectMap(Itinerary::getId, it -> it);

        return Mono.zip(
                routeHistoryRepository.findByUserIdOrderByTraveledAtDesc(userId).collectList(),
                itinerariesMapMono
        ).map(tuple -> {
            List<RouteHistory> history = tuple.getT1();
            Map<Long, Itinerary> itinMap = tuple.getT2();

            int totalTrips = history.size();
            double totalDist = 0.0;
            int totalDur = 0;
            Map<String, Integer> destFreq = new HashMap<>();

            for (RouteHistory h : history) {
                totalDur += (h.getDurationMinutes() != null ? h.getDurationMinutes() : 0);
                Itinerary it = itinMap.get(h.getItineraryId());
                if (it != null) {
                    totalDist += (it.getDistance() != null ? it.getDistance() : 0.0);
                    if (it.getEndLocation() != null) {
                        destFreq.merge(it.getEndLocation(), 1, Integer::sum);
                    }
                }
            }

            String topDest = destFreq.entrySet().stream()
                    .max(Map.Entry.comparingByValue())
                    .map(Map.Entry::getKey)
                    .orElse("Aucune destination");

            double avgDist = totalTrips > 0 ? Math.round((totalDist / totalTrips) * 100.0) / 100.0 : 0.0;
            double avgDur = totalTrips > 0 ? Math.round(((double) totalDur / totalTrips) * 10.0) / 10.0 : 0.0;

            return RouteStatsResponse.builder()
                    .userId(userId)
                    .totalTrips(totalTrips)
                    .savedItinerariesCount(itinMap.size())
                    .totalDistanceKm(Math.round(totalDist * 100.0) / 100.0)
                    .totalDurationMinutes(totalDur)
                    .averageDistanceKm(avgDist)
                    .averageDurationMinutes(avgDur)
                    .mostFrequentDestination(topDest)
                    .build();
        });
    }

    // ── Export user history as CSV ────────────────────────────────────────────
    public Mono<String> exportCsvByUserId(String userId) {
        return routeHistoryRepository.findByUserIdOrderByTraveledAtDesc(userId)
                .collectList()
                .map(list -> {
                    StringBuilder sb = new StringBuilder("HistoryId,UserId,ItineraryId,TraveledAt,DurationMinutes\n");
                    for (RouteHistory h : list) {
                        sb.append(h.getId()).append(',')
                          .append(h.getUserId()).append(',')
                          .append(h.getItineraryId()).append(',')
                          .append(h.getTraveledAt()).append(',')
                          .append(h.getDurationMinutes()).append('\n');
                    }
                    return sb.toString();
                });
    }

    private Mono<RouteHistory> findOwned(Long id, CurrentUser user) {
        return routeHistoryRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("RouteHistory", id)))
                .doOnNext(h -> user.checkAccess(h.getUserId()));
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
