package com.saferoute.routeservice.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.saferoute.routeservice.config.RiskZoneClient;
import com.saferoute.routeservice.config.RiskZoneClient.Zone;
import com.saferoute.routeservice.dto.RouteOptionResponse;
import com.saferoute.routeservice.entity.RiskLevel;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@SuppressWarnings("null")
class RouteSearchServiceTest {

    private final RiskZoneClient zones = mock(RiskZoneClient.class);
    private final RouteSearchService service =
            new RouteSearchService(zones, null, null, new ObjectMapper());

    @BeforeEach
    void aucuneZone() {
        when(zones.zones()).thenReturn(Mono.just(List.of()));
    }

    /** A zone on the direct route only: a detour becomes the recommended option. */
    @Test
    void routeAvoidsTheZonesOfMs5() {
        when(zones.zones()).thenReturn(Mono.just(List.of(
                new Zone("zone-1", 36.8174, 10.2036, 200, 80))));
        StepVerifier.create(service.suggest(36.8065, 10.1815, 36.8500, 10.2700))
                .assertNext(r -> {
                    assertThat(r.getOptions().get(0).getSafetyScore()).isEqualTo(20);
                    assertThat(r.getOptions().get(0).getRiskLevel()).isEqualTo("HIGH");
                    assertThat(r.getRecommended().getLabel()).startsWith("Alternative");
                    assertThat(r.getRecommended().getSafetyScore()).isEqualTo(100);
                })
                .verifyComplete();
    }

    @Test
    void withoutAnyZoneTheDirectRouteIsRecommended() {
        StepVerifier.create(service.suggest(36.8065, 10.1815, 36.8500, 10.2700))
                .assertNext(r -> assertThat(r.getRecommended().getLabel()).isEqualTo("Itinéraire direct"))
                .verifyComplete();
    }

    @Test
    void suggestReturnsThreeOptionsAndRecommendsTheSafest() {
        StepVerifier.create(service.suggest(36.8065, 10.1815, 36.8500, 10.2700))
                .assertNext(r -> {
                    assertThat(r.getOptions()).hasSize(3);
                    assertThat(r.getOptions().stream().filter(RouteOptionResponse::isRecommended)).hasSize(1);
                    int best = r.getOptions().stream().mapToInt(RouteOptionResponse::getSafetyScore).max().orElseThrow();
                    assertThat(r.getRecommended().getSafetyScore()).isEqualTo(best);
                    assertThat(r.getOptions()).allSatisfy(o -> {
                        assertThat(o.getSafetyScore()).isBetween(0, 100);
                        assertThat(o.getDistanceKm()).isPositive();
                    });
                })
                .verifyComplete();
    }

    @Test
    void noScoreIsInventedWhenMs5IsDown() {
        when(zones.zones()).thenReturn(Mono.error(new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE)));
        StepVerifier.create(service.suggest(36.8065, 10.1815, 36.8500, 10.2700))
                .verifyError(ResponseStatusException.class);
    }

    /** Same limits as MS5: 34 = MOYEN, 67 = ELEVE. */
    @Test
    void riskLevelsMatchMs5() {
        assertThat(List.of(33, 34, 66, 67).stream().map(risk -> RiskLevel.fromSafetyScore(100 - risk)))
                .containsExactly(RiskLevel.LOW, RiskLevel.MEDIUM, RiskLevel.MEDIUM, RiskLevel.HIGH);
    }

    @Test
    void sameDepartureAndArrivalIsRejected() {
        assertThatThrownBy(() -> service.suggest(36.8, 10.1, 36.8, 10.1))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
