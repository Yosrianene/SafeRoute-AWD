package com.saferoute.notificationservice.repository;

import com.saferoute.notificationservice.document.Notification;
import com.saferoute.notificationservice.document.NotificationType;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface NotificationRepository extends ReactiveMongoRepository<Notification, String> {

    Flux<Notification> findByUserIdOrderByDateDesc(String userId);

    Flux<Notification> findByUserIdAndStatusOrderByDateDesc(String userId, String status);

    Flux<Notification> findByUserIdAndTypeOrderByDateDesc(String userId, NotificationType type);

    Mono<Long> countByUserIdAndStatus(String userId, String status);

    Mono<Long> countByUserIdAndLuFalse(String userId);

    Mono<Boolean> existsByEventIdAndUserId(String eventId, String userId);

    Mono<Void> deleteByUserId(String userId);
}
