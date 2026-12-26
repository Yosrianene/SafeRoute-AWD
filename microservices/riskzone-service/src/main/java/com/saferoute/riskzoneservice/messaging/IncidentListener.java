package com.saferoute.riskzoneservice.messaging;

import com.saferoute.riskzoneservice.config.RabbitConfig;
import com.saferoute.riskzoneservice.dto.IncidentEvent;
import com.saferoute.riskzoneservice.service.RiskZoneService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.support.AmqpHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;

/**
 * Receives the incidents validated or revoked by MS2. If MS5 is stopped, messages wait in the queue.
 * If the processing fails 3 times, the message goes to "riskzone.incidents.dlq".
 */
@Slf4j
@Component
public class IncidentListener {

    private final RiskZoneService service;

    public IncidentListener(RiskZoneService service) {
        this.service = service;
    }

    @RabbitListener(queues = "${riskzone.rabbit.queue}")
    public void onIncident(IncidentEvent event, @Header(AmqpHeaders.RECEIVED_ROUTING_KEY) String routingKey) {
        log.info("<< [RabbitMQ] {} : {}", routingKey, event);
        if (RabbitConfig.INCIDENT_REVOKED.equals(routingKey)) {
            service.revoke(event);
        } else {
            service.ingest(event);
        }
    }
}
