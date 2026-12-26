package com.saferoute.notificationservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.saferoute.notificationservice.config.RiskZoneClient;
import com.saferoute.notificationservice.dto.SubscriptionRequest;
import com.saferoute.notificationservice.exception.ResourceNotFoundException;
import com.saferoute.notificationservice.mapper.SubscriptionMapper;
import com.saferoute.notificationservice.repository.SubscriptionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import reactor.core.publisher.Mono;

/** On ne peut suivre qu'une zone qui existe dans MS5. */
class SubscriptionServiceTest {

    private final SubscriptionRepository abonnements = mock(SubscriptionRepository.class);
    private final RiskZoneClient ms5 = mock(RiskZoneClient.class);
    private final SubscriptionService service = new SubscriptionService(abonnements, new SubscriptionMapper(), ms5);

    @BeforeEach
    void setUp() {
        when(abonnements.findByUserIdAndZoneIgnoreCase(any(), any())).thenReturn(Mono.empty());
        when(abonnements.save(any())).thenAnswer(c -> Mono.just(c.getArgument(0)));
    }

    @Test
    void suitUneZoneDeMs5() {
        when(ms5.zone("zone-1-2")).thenReturn(Mono.just(new RiskZoneClient.Zone("zone-1-2", 36.8, 10.1, 70, "ELEVE")));
        assertThat(service.subscribe("u1", new SubscriptionRequest(" zone-1-2 ")).block().getZone()).isEqualTo("zone-1-2");
    }

    @Test
    void refuseUnNomLibre() {
        when(ms5.zone("Tunis-Centre")).thenReturn(Mono.error(new ResourceNotFoundException("introuvable")));
        assertThatThrownBy(() -> service.subscribe("u1", new SubscriptionRequest("Tunis-Centre")).block())
                .isInstanceOf(ResourceNotFoundException.class);
        verify(abonnements, never()).save(any());
    }
}
