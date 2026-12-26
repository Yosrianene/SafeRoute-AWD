package com.saferoute.routeservice.repository;

import com.saferoute.routeservice.entity.RouteHistory;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

/**
 * Reactive repository for {@link RouteHistory} entities.
 */
@Repository
public interface RouteHistoryRepository extends ReactiveCrudRepository<RouteHistory, Long> {

    /**
     * Find all history records for a given user, ordered by travel date descending.
     */
    Flux<RouteHistory> findByUserIdOrderByTraveledAtDesc(String userId);

    /**
     * Find all history records for a given itinerary.
     */
    Flux<RouteHistory> findByItineraryId(Long itineraryId);

    /**
     * Delete all history records referencing a given itinerary.
     */
    Mono<Void> deleteByItineraryId(Long itineraryId);

    /**
     * Delete all history records belonging to a given user.
     */
    Mono<Void> deleteByUserId(String userId);
}
