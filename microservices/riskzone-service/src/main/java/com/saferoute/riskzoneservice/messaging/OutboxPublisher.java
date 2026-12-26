package com.saferoute.riskzoneservice.messaging;

import com.saferoute.riskzoneservice.config.RiskProperties;
import com.saferoute.riskzoneservice.entity.OutboxEvent;
import com.saferoute.riskzoneservice.repository.OutboxEventRepository;
import java.nio.charset.StandardCharsets;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.core.MessageBuilder;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Sends the waiting events in order. If RabbitMQ is stopped they stay in MongoDB and are sent later.
 * After a crash an event can be sent twice: consumers should rely on zoneId / eventId.
 */
@Slf4j
@Component
public class OutboxPublisher {

    private final OutboxEventRepository outbox;
    private final RabbitTemplate rabbitTemplate;
    private final String exchange;
    private boolean brokerDown;

    public OutboxPublisher(OutboxEventRepository outbox, RabbitTemplate rabbitTemplate, RiskProperties props) {
        this.outbox = outbox;
        this.rabbitTemplate = rabbitTemplate;
        this.exchange = props.rabbit().exchange();
    }

    @Scheduled(fixedDelayString = "${riskzone.outbox-delay-ms}")
    public synchronized void sendPending() {
        for (OutboxEvent e : outbox.findTop100ByOrderByIdAsc()) {
            try {
                rabbitTemplate.send(exchange, e.getRoutingKey(), MessageBuilder
                        .withBody(e.getPayload().getBytes(StandardCharsets.UTF_8))
                        .setContentType(MessageProperties.CONTENT_TYPE_JSON)
                        .setContentEncoding(StandardCharsets.UTF_8.name())
                        .build());
            } catch (AmqpException ex) {
                if (!brokerDown) {
                    log.warn("RabbitMQ unreachable, events kept in MongoDB: {}", ex.getMessage());
                }
                brokerDown = true;
                return;
            }
            brokerDown = false;
            outbox.delete(e);
            log.info(">> [RabbitMQ] {} : {}", e.getRoutingKey(), e.getPayload());
        }
    }
}
