package com.saferoute.sos;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.saferoute.sos.messaging.RabbitMQConfig;
import com.saferoute.sos.messaging.UserBlockedEvent;
import com.saferoute.sos.messaging.UserEventConsumer;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class UserEventConsumerTest {

    @Test
    void rabbitExchangeMatchesSafeRouteSharedExchange() {
        assertThat(RabbitMQConfig.SOS_EXCHANGE).isEqualTo("saferoute.exchange");
        assertThat(RabbitMQConfig.ROUTING_KEY_USER_BLOCKED).isEqualTo("user.blocked");
        assertThat(RabbitMQConfig.USER_BLOCKED_QUEUE).isEqualTo("sos.user.blocked.queue");
    }

    @Test
    void consumesUserBlockedEventFromUserServiceJson() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        String ms1Payload = "{\"keycloakId\":\"kc-user-42\",\"message\":\"Utilisateur bloque par un administrateur\"}";
        UserBlockedEvent event = mapper.readValue(ms1Payload, UserBlockedEvent.class);

        UserEventConsumer consumer = new UserEventConsumer();
        consumer.onUserBlocked(event);

        assertThat(consumer.isUserBlocked("kc-user-42")).isTrue();
        assertThat(consumer.isUserBlocked("kc-other")).isFalse();
    }

    @Test
    void ignoresNullOrBlankUserBlockedEvent() {
        UserEventConsumer consumer = new UserEventConsumer();
        consumer.onUserBlocked(null);
        consumer.onUserBlocked(new UserBlockedEvent("   ", "ignored"));

        assertThat(consumer.getBlockedKeycloakIds()).isEmpty();
    }
}
