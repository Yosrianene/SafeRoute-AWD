package com.saferoute.sos.messaging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Consommateur RabbitMQ côté MS4 (sos-service) à l'écoute des événements
 * "user.blocked" émis par MS1 (user-service) sur l'exchange commun "saferoute.exchange".
 */
@Component
@ConditionalOnProperty(name = "saferoute.messaging.rabbitmq.enabled", havingValue = "true")
public class UserEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(UserEventConsumer.class);

    private final Set<String> blockedKeycloakIds = ConcurrentHashMap.newKeySet();

    @RabbitListener(queues = RabbitMQConfig.USER_BLOCKED_QUEUE)
    public void onUserBlocked(UserBlockedEvent event) {
        if (event == null || event.getKeycloakId() == null || event.getKeycloakId().isBlank()) {
            log.warn("[RABBITMQ <- MS1] Événement user.blocked ignoré (keycloakId manquant)");
            return;
        }
        blockedKeycloakIds.add(event.getKeycloakId());
        log.info("[RABBITMQ <- MS1] Utilisateur bloqué reçu depuis user-service : keycloakId={} | message='{}'",
                event.getKeycloakId(), event.getMessage());
    }

    public boolean isUserBlocked(String keycloakId) {
        return keycloakId != null && blockedKeycloakIds.contains(keycloakId);
    }

    public Set<String> getBlockedKeycloakIds() {
        return Collections.unmodifiableSet(blockedKeycloakIds);
    }
}
