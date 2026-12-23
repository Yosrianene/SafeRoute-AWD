package com.example.incident_service.event;

import com.example.incident_service.config.RabbitConfig;
import com.example.incident_service.model.Incident;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Component
public class IncidentEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(IncidentEventPublisher.class);

    private final RabbitTemplate rabbitTemplate;

    public IncidentEventPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void incidentValidated(Incident i) {
        IncidentValidatedEvent event = new IncidentValidatedEvent(
                i.getId(),
                i.getType().name(),
                i.getLatitude(),
                i.getLongitude(),
                i.getGravite(),
                i.getDate() != null ? i.getDate().toString() : null);
        try {
            rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE, RabbitConfig.ROUTING_KEY_VALIDATED, event);
            log.info("Evenement IncidentValidated publie pour l'incident {}", i.getId());
        } catch (AmqpException e) {
            log.error("Publication impossible pour l'incident {} : {}", i.getId(), e.getMessage());
        }
    }
}