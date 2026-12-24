package com.saferoute.user_service.messaging;

import com.saferoute.user_service.config.RabbitConfig;
import com.saferoute.user_service.event.UserBlockedEvent;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class UserEventListener {

    @RabbitListener(queues = RabbitConfig.USER_BLOCKED_QUEUE)
    public void onUserBlocked(UserBlockedEvent event) {
        System.out.println("<< [RabbitMQ] Recu : utilisateur " + event.keycloakId() + " -> " + event.message());
    }
}
