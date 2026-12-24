package com.saferoute.notificationservice.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configuration RabbitMQ pour la consommation des événements d'incidents.
 * Inclut une Dead-Letter Exchange (DLX) et Dead-Letter Queue (DLQ)
 * pour éviter toute boucle infinie sur les messages invalides.
 */
@Configuration
public class RabbitConfig {

    @Value("${notification.rabbitmq.exchange:saferoute.incidents.exchange}")
    private String exchangeName;

    @Value("${notification.rabbitmq.queue:notification.incident.validated.queue}")
    private String queueName;

    @Value("${notification.rabbitmq.routing-key:incident.validated}")
    private String routingKey;

    @Value("${notification.rabbitmq.dlx-exchange:saferoute.incidents.dlx}")
    private String dlxExchangeName;

    @Value("${notification.rabbitmq.dlq:notification.incident.validated.dlq}")
    private String dlqName;

    @Bean
    public TopicExchange incidentExchange() {
        return ExchangeBuilder.topicExchange(exchangeName).durable(true).build();
    }

    @Bean
    public DirectExchange deadLetterExchange() {
        return ExchangeBuilder.directExchange(dlxExchangeName).durable(true).build();
    }

    @Bean
    public Queue incidentValidatedQueue() {
        return QueueBuilder.durable(queueName)
                .withArgument("x-dead-letter-exchange", dlxExchangeName)
                .withArgument("x-dead-letter-routing-key", dlqName)
                .build();
    }

    @Bean
    public Queue incidentValidatedDlq() {
        return QueueBuilder.durable(dlqName).build();
    }

    @Bean
    public Binding incidentValidatedBinding(Queue incidentValidatedQueue, TopicExchange incidentExchange) {
        return BindingBuilder.bind(incidentValidatedQueue).to(incidentExchange).with(routingKey);
    }

    @Bean
    public Binding dlqBinding(Queue incidentValidatedDlq, DirectExchange deadLetterExchange) {
        return BindingBuilder.bind(incidentValidatedDlq).to(deadLetterExchange).with(dlqName);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
