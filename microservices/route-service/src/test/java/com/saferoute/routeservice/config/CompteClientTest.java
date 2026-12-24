package com.saferoute.routeservice.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

class CompteClientTest {

    private final Jwt jwt = Jwt.withTokenValue("jeton").header("alg", "none").subject("u1").build();
    private final AtomicInteger appels = new AtomicInteger();

    /** Faux user-service qui répond toujours la même chose. */
    private CompteClient userServiceRepond(HttpStatus statut, String corps) {
        return new CompteClient(WebClient.builder().exchangeFunction(requete -> {
            appels.incrementAndGet();
            assertThat(requete.url()).hasToString("http://user-service/api/users/u1");
            assertThat(requete.headers().getFirst("Authorization")).isEqualTo("Bearer jeton");
            return Mono.just(ClientResponse.create(statut).header("Content-Type", "application/json").body(corps).build());
        }).build());
    }

    @Test
    void bloqueSiUserServiceRepond403EtReponseGardee() {
        CompteClient comptes = userServiceRepond(HttpStatus.FORBIDDEN, "{}");
        assertThat(comptes.estBloque(jwt).block()).isTrue();
        assertThat(comptes.estBloque(jwt).block()).isTrue();
        assertThat(appels).hasValue(1);
    }

    @Test
    void leStatutDuProfilEstLu() {
        assertThat(userServiceRepond(HttpStatus.OK, "{\"status\":\"BLOCKED\"}").estBloque(jwt).block()).isTrue();
        assertThat(userServiceRepond(HttpStatus.OK, "{\"status\":\"ACTIVE\"}").estBloque(jwt).block()).isFalse();
    }

    @Test
    void profilInconnuOuServiceEnPanneLaissePasser() {
        assertThat(userServiceRepond(HttpStatus.NOT_FOUND, "{}").estBloque(jwt).block()).isFalse();
        assertThat(userServiceRepond(HttpStatus.INTERNAL_SERVER_ERROR, "{}").estBloque(jwt).block()).isFalse();
    }
}
