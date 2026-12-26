package com.saferoute.notificationservice.repository;

import com.saferoute.notificationservice.document.Subscription;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface SubscriptionRepository extends ReactiveMongoRepository<Subscription, String> {

    Flux<Subscription> findByUserId(String userId);

    Flux<Subscription> findByZoneIgnoreCase(String zone);

    Mono<Subscription> findByUserIdAndZoneIgnoreCase(String userId, String zone);
}
