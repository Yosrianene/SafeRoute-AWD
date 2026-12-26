package com.saferoute.notificationservice.messaging;

import com.saferoute.notificationservice.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/** Reçoit les changements de zones à risque de MS5 et prévient les abonnés de la zone. */
@Slf4j
@Component
@RequiredArgsConstructor
public class RiskZoneListener {

    private final NotificationService notificationService;

    @RabbitListener(queues = "${notification.riskzone.queue}")
    public void onRiskZone(RiskZoneEvent event) {
        if (event == null || !StringUtils.hasText(event.getZoneId()) || !StringUtils.hasText(event.getEventId())) {
            log.warn("Événement de zone invalide -> DLQ : {}", event);
            throw new AmqpRejectAndDontRequeueException("Événement de zone invalide (eventId ou zoneId manquant)");
        }
        try {
            log.info("Réception {} zoneId={} niveau={}", event.getEventType(), event.getZoneId(), event.getLevel());
            notificationService.processRiskZone(event).block();
        } catch (Exception ex) {
            log.error("Erreur lors du traitement de eventId={} -> DLQ", event.getEventId(), ex);
            throw new AmqpRejectAndDontRequeueException("Échec traitement zone à risque", ex);
        }
    }
}
