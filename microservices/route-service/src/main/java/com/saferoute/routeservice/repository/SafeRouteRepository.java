package com.saferoute.routeservice.repository;

import com.saferoute.routeservice.entity.SafeRoute;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Mono;

/**
 * Reactive repository for {@link SafeRoute} entities.
 */
@Repository
public interface SafeRouteRepository extends ReactiveCrudRepository<SafeRoute, Long> {

    /**
     * Find the safety analysis result for a given itinerary.
     */
    Mono<SafeRoute> findByItineraryId(Long itineraryId);

    /**
     * Delete the analysis result for a given itinerary.
     */
    Mono<Void> deleteByItineraryId(Long itineraryId);
}
