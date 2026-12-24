package com.example.incident_service.event;

import com.example.incident_service.config.RabbitConfig;
import com.example.incident_service.repository.OutboxEventRepository;
import java.nio.charset.StandardCharsets;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.core.MessageBuilder;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Envoie les événements en attente, dans l'ordre. Si RabbitMQ est arrêté, ils restent
 * en base et sont renvoyés plus tard. Un événement peut arriver deux fois en cas
 * d'arrêt brutal : les consommateurs doivent se baser sur incidentId.
 */
@Component
public class OutboxPublisher {

    private static final Logger log = LoggerFactory.getLogger(OutboxPublisher.class);

    private final OutboxEventRepository outbox;
    private final RabbitTemplate rabbitTemplate;
    private boolean brokerInjoignable;

    public OutboxPublisher(OutboxEventRepository outbox, RabbitTemplate rabbitTemplate) {
        this.outbox = outbox;
        this.rabbitTemplate = rabbitTemplate;
    }

    @Scheduled(fixedDelayString = "${incident.outbox.delay-ms:5000}",
               initialDelayString = "${incident.outbox.delay-ms:5000}")
    public synchronized void envoyerEnAttente() {
        for (OutboxEvent e : outbox.findTop100ByOrderByIdAsc()) {
            try {
                rabbitTemplate.send(RabbitConfig.EXCHANGE, e.getRoutingKey(), MessageBuilder
                        .withBody(e.getPayload().getBytes(StandardCharsets.UTF_8))
                        .setContentType(MessageProperties.CONTENT_TYPE_JSON)
                        .setContentEncoding(StandardCharsets.UTF_8.name())
                        .build());
            } catch (AmqpException ex) {
                if (!brokerInjoignable) {
                    log.warn("RabbitMQ injoignable, evenements conserves en base : {}", ex.getMessage());
                }
                brokerInjoignable = true;
                return;
            }
            brokerInjoignable = false;
            outbox.delete(e);
            log.info("Evenement {} publie : {}", e.getRoutingKey(), e.getPayload());
        }
    }
}
