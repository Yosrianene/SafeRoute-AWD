package com.example.incident_service.config;

import org.springframework.amqp.core.TopicExchange;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    /** Exchange commun à SafeRoute (même nom que dans user-service). */
    public static final String EXCHANGE = "saferoute.exchange";
    public static final String ROUTING_KEY_VALIDATED = "incident.validated";
    /** Un incident validé a ensuite été rejeté ou supprimé. */
    public static final String ROUTING_KEY_REVOKED = "incident.revoked";

    @Bean
    public TopicExchange saferouteExchange() {
        return new TopicExchange(EXCHANGE);
    }
}
