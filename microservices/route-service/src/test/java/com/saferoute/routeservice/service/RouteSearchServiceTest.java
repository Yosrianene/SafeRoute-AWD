package com.saferoute.routeservice.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.saferoute.routeservice.dto.RouteOptionResponse;
import org.junit.jupiter.api.Test;
import reactor.test.StepVerifier;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SuppressWarnings("null")
class RouteSearchServiceTest {

    private final RouteSearchService service =
            new RouteSearchService(new RiskEstimator(), null, null, new ObjectMapper());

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
    void sameDepartureAndArrivalIsRejected() {
        assertThatThrownBy(() -> service.suggest(36.8, 10.1, 36.8, 10.1))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
