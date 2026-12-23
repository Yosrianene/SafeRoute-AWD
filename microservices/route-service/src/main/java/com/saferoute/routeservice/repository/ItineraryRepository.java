package com.saferoute.routeservice.repository;

import com.saferoute.routeservice.entity.Itinerary;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;

/**
 * Reactive repository for {@link Itinerary} entities.
 */
@Repository
public interface ItineraryRepository extends ReactiveCrudRepository<Itinerary, Long> {

    /**
     * Find all itineraries belonging to the given user.
     */
    Flux<Itinerary> findByUserId(String userId);
}
