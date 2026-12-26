package com.saferoute.routeservice.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

class RiskZoneClientTest {

    private final Jwt jwt = Jwt.withTokenValue("jeton").header("alg", "none").subject("u1").build();

    private List<RiskZoneClient.Zone> ms5Repond(HttpStatus statut, String corps) {
        RiskZoneClient client = new RiskZoneClient(WebClient.builder().exchangeFunction(requete -> {
            assertThat(requete.url()).hasToString("http://riskzone-service/api/risk-zones");
            assertThat(requete.headers().getFirst("Authorization")).isEqualTo("Bearer jeton");
            return Mono.just(ClientResponse.create(statut).header("Content-Type", "application/json").body(corps).build());
        }).build());
        return client.zones()
                .contextWrite(ReactiveSecurityContextHolder.withAuthentication(new JwtAuthenticationToken(jwt)))
                .block();
    }

    @Test
    void litLesZones() {
        assertThat(ms5Repond(HttpStatus.OK, "[{\"id\":\"zone-1-2\",\"latitude\":36.8,\"longitude\":10.1,"
                + "\"radiusMeters\":200.0,\"riskScore\":70,\"level\":\"ELEVE\"}]"))
                .containsExactly(new RiskZoneClient.Zone("zone-1-2", 36.8, 10.1, 200, 70));
    }

    @Test
    void aucuneZoneEstDifferentDeServiceEnPanne() {
        assertThat(ms5Repond(HttpStatus.OK, "[]")).isEmpty();
        assertThatThrownBy(() -> ms5Repond(HttpStatus.SERVICE_UNAVAILABLE, "{}"))
                .isInstanceOf(ResponseStatusException.class).hasMessageContaining("503");
    }
}
