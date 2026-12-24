package com.saferoute.notificationservice.repository;

import com.saferoute.notificationservice.document.NotificationPreference;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import reactor.core.publisher.Mono;

public interface NotificationPreferenceRepository extends ReactiveMongoRepository<NotificationPreference, String> {

    Mono<NotificationPreference> findByUserId(Long userId);

    Mono<Boolean> existsByUserId(Long userId);

    Mono<Void> deleteByUserId(Long userId);
}
