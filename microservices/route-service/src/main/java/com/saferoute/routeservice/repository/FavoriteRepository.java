package com.saferoute.routeservice.repository;

import com.saferoute.routeservice.entity.Favorite;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

/**
 * Reactive repository for {@link Favorite} entities.
 */
@Repository
public interface FavoriteRepository extends ReactiveCrudRepository<Favorite, Long> {

    /**
     * Find all favorites for a given user.
     */
    Flux<Favorite> findByUserId(String userId);

    /**
     * Find a specific favorite by user and itinerary.
     */
    Mono<Favorite> findByUserIdAndItineraryId(String userId, Long itineraryId);

    /**
     * Delete the favorite record matching user + itinerary.
     */
    Mono<Void> deleteByUserIdAndItineraryId(String userId, Long itineraryId);

    /**
     * Delete all favorite records referencing a given itinerary.
     */
    Mono<Void> deleteByItineraryId(Long itineraryId);
}
