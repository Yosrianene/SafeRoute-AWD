package com.saferoute.notificationservice.service;

import com.saferoute.notificationservice.config.RiskZoneClient;
import com.saferoute.notificationservice.document.Subscription;
import com.saferoute.notificationservice.dto.SubscriptionRequest;
import com.saferoute.notificationservice.dto.SubscriptionResponse;
import com.saferoute.notificationservice.exception.ForbiddenException;
import com.saferoute.notificationservice.exception.ResourceNotFoundException;
import com.saferoute.notificationservice.mapper.SubscriptionMapper;
import com.saferoute.notificationservice.repository.SubscriptionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class SubscriptionService {

    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionMapper subscriptionMapper;
    private final RiskZoneClient riskZones;

    /** La zone doit exister dans MS5 : un nom libre ne recevrait jamais d'alerte. */
    public Mono<SubscriptionResponse> subscribe(String userId, SubscriptionRequest request) {
        String normalizedZone = request.getZone().trim();
        return subscriptionRepository.findByUserIdAndZoneIgnoreCase(userId, normalizedZone)
                .switchIfEmpty(Mono.defer(() -> riskZones.zone(normalizedZone).flatMap(zone -> {
                    Subscription sub = Subscription.builder()
                            .userId(userId)
                            .zone(zone.id())
                            .createdAt(Instant.now())
                            .build();
                    return subscriptionRepository.save(sub);
                })))
                .map(subscriptionMapper::toResponse)
                .doOnSuccess(r -> log.info("Abonnement zone='{}' pour userId={}", normalizedZone, userId));
    }

    public Flux<SubscriptionResponse> getMySubscriptions(String userId) {
        return subscriptionRepository.findByUserId(userId)
                .map(subscriptionMapper::toResponse);
    }

    public Mono<Void> unsubscribe(String id, String userId) {
        return subscriptionRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Abonnement introuvable, id=" + id)))
                .flatMap(sub -> {
                    if (!sub.getUserId().equals(userId)) {
                        return Mono.error(new ForbiddenException("Accès refusé : cet abonnement ne vous appartient pas"));
                    }
                    return subscriptionRepository.delete(sub);
                })
                .doOnSuccess(v -> log.info("Désabonnement id={} pour userId={}", id, userId));
    }
}
