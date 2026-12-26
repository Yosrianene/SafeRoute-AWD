package com.saferoute.riskzoneservice.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * RabbitMQ wiring, on the exchange shared by the whole project ("saferoute.exchange").
 *   IN  : incident.validated, incident.revoked (published by MS2) -> queue "riskzone.incidents.queue"
 *   OUT : riskzone.created, riskzone.updated, riskzone.removed -> any service that binds its own queue
 *         incident.located = a validated incident + the id of its zone -> MS7
 */
@Configuration
public class RabbitConfig {

    public static final String INCIDENT_VALIDATED = "incident.validated";
    public static final String INCIDENT_REVOKED = "incident.revoked";

    public static final String INCIDENT_LOCATED = "incident.located";

    public static final String ZONE_CREATED = "riskzone.created";
    public static final String ZONE_UPDATED = "riskzone.updated";
    public static final String ZONE_REMOVED = "riskzone.removed";

    private final RiskProperties.Rabbit rabbit;

    public RabbitConfig(RiskProperties props) {
        this.rabbit = props.rabbit();
    }

    @Bean
    TopicExchange saferouteExchange() {
        return new TopicExchange(rabbit.exchange());
    }

    /** One queue for both keys, so "validated" then "revoked" are always handled in order. */
    @Bean
    Queue incidentsQueue() {
        return QueueBuilder.durable(rabbit.queue())
                .deadLetterExchange("")
                .deadLetterRoutingKey(rabbit.deadLetterQueue())
                .build();
    }

    /** Messages that could not be processed, kept for inspection. */
    @Bean
    Queue incidentsDeadLetterQueue() {
        return QueueBuilder.durable(rabbit.deadLetterQueue()).build();
    }

    @Bean
    Binding validatedBinding(Queue incidentsQueue, TopicExchange saferouteExchange) {
        return BindingBuilder.bind(incidentsQueue).to(saferouteExchange).with(INCIDENT_VALIDATED);
    }

    @Bean
    Binding revokedBinding(Queue incidentsQueue, TopicExchange saferouteExchange) {
        return BindingBuilder.bind(incidentsQueue).to(saferouteExchange).with(INCIDENT_REVOKED);
    }

    /** JSON <-> Java object. A message without content_type is also treated as JSON. */
    @Bean
    MessageConverter jsonMessageConverter(ObjectMapper objectMapper) {
        Jackson2JsonMessageConverter converter = new Jackson2JsonMessageConverter(objectMapper);
        converter.setAssumeSupportedContentType(true);
        return converter;
    }
}
