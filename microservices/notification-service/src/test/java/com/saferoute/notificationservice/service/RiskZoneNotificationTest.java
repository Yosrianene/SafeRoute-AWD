package com.saferoute.notificationservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.saferoute.notificationservice.document.Notification;
import com.saferoute.notificationservice.document.NotificationType;
import com.saferoute.notificationservice.document.Subscription;
import com.saferoute.notificationservice.mapper.NotificationMapper;
import com.saferoute.notificationservice.messaging.RiskZoneEvent;
import com.saferoute.notificationservice.repository.NotificationRepository;
import com.saferoute.notificationservice.repository.SubscriptionRepository;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

/** Un abonné à "zone-1-2" est prévenu quand le niveau de risque change (sans MongoDB ni RabbitMQ). */
class RiskZoneNotificationTest {

    private final List<Notification> creees = new ArrayList<>();
    private final NotificationRepository notifications = mock(NotificationRepository.class);
    private final SubscriptionRepository abonnements = mock(SubscriptionRepository.class);
    private final NotificationService service =
            new NotificationService(notifications, abonnements, new NotificationMapper());

    @BeforeEach
    void setUp() {
        when(abonnements.findByZoneIgnoreCase("zone-1-2"))
                .thenReturn(Flux.just(Subscription.builder().userId("u1").zone("zone-1-2").build()));
        when(notifications.existsByEventIdAndUserId(any(), any())).thenAnswer(c -> Mono.just(
                creees.stream().anyMatch(n -> n.getEventId().equals(c.getArgument(0)))));
        when(notifications.save(any())).thenAnswer(c -> {
            creees.add(c.getArgument(0));
            return Mono.just(c.getArgument(0));
        });
    }

    private void recevoir(String eventId, String avant, String apres) {
        service.processRiskZone(RiskZoneEvent.builder().eventId(eventId).eventType("riskzone.updated")
                .zoneId("zone-1-2").previousLevel(avant).level(apres).riskScore(70).incidentCount(3).build()).block();
    }

    @Test
    void changementDeNiveauNotifieUneSeuleFois() {
        recevoir("e1", "MOYEN", "ELEVE");
        recevoir("e1", "MOYEN", "ELEVE");
        assertThat(creees).hasSize(1);
        assertThat(creees.get(0).getUserId()).isEqualTo("u1");
        assertThat(creees.get(0).getType()).isEqualTo(NotificationType.RISK_ZONE);
        assertThat(creees.get(0).getPriority()).isEqualTo("HIGH");
        assertThat(creees.get(0).getMetadata()).isEqualTo("zone-1-2");
    }

    @Test
    void memeNiveauNeNotifiePas() {
        recevoir("e1", "ELEVE", "ELEVE");
        assertThat(creees).isEmpty();
    }

    @Test
    void zoneSupprimeeNotifie() {
        recevoir("e1", "FAIBLE", null);
        assertThat(creees).singleElement().extracting(Notification::getPriority).isEqualTo("LOW");
    }
}
