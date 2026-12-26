package com.saferoute.user_service.messaging;

import com.saferoute.user_service.config.RabbitConfig;
import com.saferoute.user_service.event.UserBlockedEvent;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Component
public class UserEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    public UserEventPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void publishUserBlocked(String keycloakId) {
        UserBlockedEvent event = new UserBlockedEvent(keycloakId, "Utilisateur bloque par un administrateur");
        try {
            rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE, RabbitConfig.USER_BLOCKED_KEY, event);
            System.out.println(">> [RabbitMQ] Evenement publie : user.blocked -> " + keycloakId);
        } catch (AmqpException e) {
            // RabbitMQ indisponible : l'utilisateur est deja bloque en base, on ne fait pas echouer la requete
            System.err.println("!! [RabbitMQ] Evenement user.blocked non envoye pour " + keycloakId + " : " + e.getMessage());
        }
    }
}
