package com.saferoute.sos.messaging;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configuration RabbitMQ (Communication Asynchrone - S7).
 * Utilise l'exchange commun SafeRoute ("saferoute.exchange") partagé avec
 * MS1 (user-service) et MS2 (incident-service).
 * Activée lorsque `saferoute.messaging.rabbitmq.enabled=true` (profils team / docker).
 */
@Configuration
@ConditionalOnProperty(name = "saferoute.messaging.rabbitmq.enabled", havingValue = "true")
public class RabbitMQConfig {

    /** Exchange commun SafeRoute (identique à user-service et incident-service). */
    public static final String SOS_EXCHANGE = "saferoute.exchange";

    public static final String SOS_TRIGGERED_QUEUE = "sos.triggered.queue";
    public static final String SOS_STATUS_QUEUE = "sos.status.changed.queue";
    public static final String SOS_LOCATION_QUEUE = "sos.location.updated.queue";

    /** Queue dédiée à MS4 pour consommer les événements user.blocked publiés par MS1 (user-service). */
    public static final String USER_BLOCKED_QUEUE = "sos.user.blocked.queue";

    public static final String ROUTING_KEY_TRIGGERED = "sos.alert.triggered";
    public static final String ROUTING_KEY_STATUS = "sos.alert.status.changed";
    public static final String ROUTING_KEY_LOCATION = "sos.alert.location.updated";
    public static final String ROUTING_KEY_USER_BLOCKED = "user.blocked";

    @Bean
    public TopicExchange sosEventsExchange() {
        return new TopicExchange(SOS_EXCHANGE, true, false);
    }

    @Bean
    public Queue sosTriggeredQueue() {
        return new Queue(SOS_TRIGGERED_QUEUE, true);
    }

    @Bean
    public Queue sosStatusQueue() {
        return new Queue(SOS_STATUS_QUEUE, true);
    }

    @Bean
    public Queue sosLocationQueue() {
        return new Queue(SOS_LOCATION_QUEUE, true);
    }

    @Bean
    public Queue sosUserBlockedQueue() {
        return new Queue(USER_BLOCKED_QUEUE, true);
    }

    @Bean
    public Binding bindSosTriggered(Queue sosTriggeredQueue, TopicExchange sosEventsExchange) {
        return BindingBuilder.bind(sosTriggeredQueue).to(sosEventsExchange).with(ROUTING_KEY_TRIGGERED);
    }

    @Bean
    public Binding bindSosStatus(Queue sosStatusQueue, TopicExchange sosEventsExchange) {
        return BindingBuilder.bind(sosStatusQueue).to(sosEventsExchange).with(ROUTING_KEY_STATUS);
    }

    @Bean
    public Binding bindSosLocation(Queue sosLocationQueue, TopicExchange sosEventsExchange) {
        return BindingBuilder.bind(sosLocationQueue).to(sosEventsExchange).with(ROUTING_KEY_LOCATION);
    }

    @Bean
    public Binding bindUserBlocked(Queue sosUserBlockedQueue, TopicExchange sosEventsExchange) {
        return BindingBuilder.bind(sosUserBlockedQueue).to(sosEventsExchange).with(ROUTING_KEY_USER_BLOCKED);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }

    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory, MessageConverter jsonMessageConverter) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(jsonMessageConverter);
        return template;
    }
}
