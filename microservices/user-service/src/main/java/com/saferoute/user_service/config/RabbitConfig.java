package com.saferoute.user_service.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "saferoute.exchange";
    public static final String USER_BLOCKED_QUEUE = "user.blocked.queue";
    public static final String USER_BLOCKED_KEY = "user.blocked";

    @Bean
    public TopicExchange saferouteExchange() {
        return new TopicExchange(EXCHANGE);
    }

    @Bean
    public Queue userBlockedQueue() {
        return new Queue(USER_BLOCKED_QUEUE, true);
    }

    @Bean
    public Binding userBlockedBinding(Queue userBlockedQueue, TopicExchange saferouteExchange) {
        return BindingBuilder.bind(userBlockedQueue).to(saferouteExchange).with(USER_BLOCKED_KEY);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }

    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory cf, MessageConverter converter) {
        RabbitTemplate template = new RabbitTemplate(cf);
        template.setMessageConverter(converter);
        return template;
    }
}
