package com.saferoute.notificationservice.messaging;

import com.saferoute.notificationservice.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/**
 * Listener RabbitMQ consommant les événements IncidentValidated.
 * Tout message invalide lève AmqpRejectAndDontRequeueException pour être
 * routé vers la Dead-Letter Queue (pas de boucle infinie).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class IncidentValidatedListener {

    private final NotificationService notificationService;

    @RabbitListener(queues = "${notification.rabbitmq.queue:notification.incident.validated.queue}")
    public void onIncidentValidated(IncidentValidatedEvent event) {
        if (event == null || !StringUtils.hasText(event.getZone()) || !StringUtils.hasText(event.getEventId())) {
            log.warn("Message IncidentValidated invalide reçu -> routage vers DLQ : {}", event);
            throw new AmqpRejectAndDontRequeueException("Événement IncidentValidated invalide (eventId ou zone manquant)");
        }

        try {
            log.info("Réception événement IncidentValidated eventId={} zone={}", event.getEventId(), event.getZone());
            notificationService.processIncidentValidated(event).block();
        } catch (Exception ex) {
            log.error("Erreur lors du traitement de IncidentValidated eventId={} -> DLQ", event.getEventId(), ex);
            throw new AmqpRejectAndDontRequeueException("Échec traitement IncidentValidated", ex);
        }
    }
}
