package com.example.incident_service.config;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class CompteClientTest {

    private final RestTemplate http = new RestTemplate();
    private final MockRestServiceServer userService = MockRestServiceServer.bindTo(http).build();
    private final CompteClient comptes = new CompteClient(http);
    private final Jwt jwt = Jwt.withTokenValue("jeton").header("alg", "none").subject("u1").build();

    @Test
    void bloqueSiUserServiceRepond403EtReponseGardee() {
        userService.expect(ExpectedCount.once(), requestTo("http://user-service/api/users/u1"))
                .andExpect(header("Authorization", "Bearer jeton")).andRespond(withStatus(HttpStatus.FORBIDDEN));
        assertThat(comptes.estBloque(jwt)).isTrue();
        assertThat(comptes.estBloque(jwt)).isTrue();
        userService.verify();
    }

    @Test
    void administrateurBloqueReconnuParSonStatut() {
        userService.expect(requestTo("http://user-service/api/users/u1"))
                .andRespond(withSuccess("{\"status\":\"BLOCKED\"}", MediaType.APPLICATION_JSON));
        assertThat(comptes.estBloque(jwt)).isTrue();
    }

    @Test
    void compteActifAccepte() {
        userService.expect(requestTo("http://user-service/api/users/u1"))
                .andRespond(withSuccess("{\"status\":\"ACTIVE\"}", MediaType.APPLICATION_JSON));
        assertThat(comptes.estBloque(jwt)).isFalse();
    }

    @Test
    void profilInconnuOuServiceEnPanneLaissePasser() {
        userService.expect(requestTo("http://user-service/api/users/u1")).andRespond(withServerError());
        userService.expect(requestTo("http://user-service/api/users/u1")).andRespond(withStatus(HttpStatus.NOT_FOUND));
        assertThat(comptes.estBloque(jwt)).isFalse();
        assertThat(comptes.estBloque(jwt)).isFalse();
        userService.verify();
    }
}
