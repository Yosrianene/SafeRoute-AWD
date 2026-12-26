package com.saferoute.routeservice;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.reactive.server.SecurityMockServerConfigurers.mockJwt;

import com.fasterxml.jackson.databind.JsonNode;
import com.saferoute.routeservice.config.CompteClient;
import com.saferoute.routeservice.config.RiskZoneClient;
import com.saferoute.routeservice.config.RiskZoneClient.Zone;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.AutoConfigureWebTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

/**
 * Droits d'accès avec de faux tokens Keycloak. MySQL doit être démarré, comme pour user-service.
 * Chaque test utilise un utilisateur unique et supprime son trajet à la fin.
 */
@SpringBootTest(properties = "eureka.client.enabled=false")
@AutoConfigureWebTestClient
class RouteApiTests {

    private static final Map<String, Object> TUNIS_MARSA = Map.of("startLocation", "Tunis", "endLocation", "La Marsa",
            "startLat", 36.8065, "startLng", 10.1815, "endLat", 36.8782, "endLng", 10.3247);

    @Autowired WebTestClient http;
    @MockBean CompteClient comptes;
    @MockBean RiskZoneClient zones;

    private final String uid = "test-" + UUID.randomUUID();
    private Long trajet;

    private WebTestClient as(String id, String role) {
        return http.mutateWith(mockJwt().jwt(j -> j.subject(id).claim("realm_access", Map.of("roles", List.of(role)))));
    }

    private WebTestClient moi() { return as(uid, "USER"); }

    private WebTestClient autre() { return as("test-autre", "USER"); }

    private JsonNode chercher() {
        JsonNode r = moi().post().uri("/api/routes/search").bodyValue(TUNIS_MARSA).exchange()
                .expectStatus().isCreated().expectBody(JsonNode.class).returnResult().getResponseBody();
        trajet = r.get("itinerary").get("id").asLong();
        return r;
    }

    @BeforeEach
    void comptesActifs() {
        when(comptes.estBloque(any())).thenReturn(Mono.just(false));
        when(zones.zones()).thenReturn(Mono.just(List.of()));
    }

    @AfterEach
    void nettoyer() {
        if (trajet != null) {
            as("admin", "ADMIN").delete().uri("/api/routes/itineraries/" + trajet).exchange();
        }
    }

    @Test
    void sansToken401() {
        http.get().uri("/api/routes/history").exchange().expectStatus().isUnauthorized();
        http.post().uri("/api/routes/search").bodyValue(TUNIS_MARSA).exchange().expectStatus().isUnauthorized();
        http.delete().uri("/api/routes/itineraries/1").exchange().expectStatus().isUnauthorized();
    }

    @Test
    void rechercheFavoriEtHistorique() {
        JsonNode r = chercher();
        assertThat(r.get("itinerary").get("userId").asText()).isEqualTo(uid);
        assertThat(r.get("options")).hasSize(3);

        Map<String, Object> corps = Map.of("itineraryId", trajet, "userId", "quelqu-un-d-autre");
        moi().post().uri("/api/routes/favorites").bodyValue(corps).exchange().expectStatus().isCreated()
                .expectBody().jsonPath("$.userId").isEqualTo(uid);
        moi().post().uri("/api/routes/favorites").bodyValue(corps).exchange().expectStatus().isEqualTo(409);
        moi().post().uri("/api/routes/history").bodyValue(corps).exchange().expectStatus().isCreated();

        moi().get().uri("/api/routes/history").exchange().expectBody().jsonPath("$.length()").isEqualTo(1);
        moi().get().uri("/api/routes/history/user/" + uid + "/stats").exchange().expectBody()
                .jsonPath("$.totalTrips").isEqualTo(1).jsonPath("$.mostFrequentDestination").isEqualTo("La Marsa");
        moi().get().uri("/api/routes/safe/itinerary/" + trajet).exchange().expectStatus().isOk();
        moi().delete().uri("/api/routes/history/user/" + uid + "/clear").exchange().expectStatus().isNoContent();
        moi().get().uri("/api/routes/history").exchange().expectBody().jsonPath("$.length()").isEqualTo(0);
    }

    @Test
    void lesDonneesDesAutresSontRefusees() {
        chercher();
        Map<String, Object> corps = Map.of("itineraryId", trajet);
        autre().get().uri("/api/routes/itineraries/" + trajet).exchange().expectStatus().isForbidden();
        autre().delete().uri("/api/routes/itineraries/" + trajet).exchange().expectStatus().isForbidden();
        autre().post().uri("/api/routes/favorites").bodyValue(corps).exchange().expectStatus().isForbidden();
        autre().post().uri("/api/routes/history").bodyValue(corps).exchange().expectStatus().isForbidden();
        autre().get().uri("/api/routes/safe/itinerary/" + trajet).exchange().expectStatus().isForbidden();
        for (String url : List.of("itineraries/user/", "favorites/user/", "history/user/")) {
            autre().get().uri("/api/routes/" + url + uid).exchange().expectStatus().isForbidden();
        }
        autre().get().uri("/api/routes/itineraries").exchange().expectStatus().isForbidden();
        autre().get().uri("/api/routes/safe/all").exchange().expectStatus().isForbidden();
        as("admin", "ADMIN").get().uri("/api/routes/itineraries").exchange().expectStatus().isOk();
        moi().get().uri("/api/routes/itineraries/" + trajet).exchange().expectStatus().isOk();
    }

    @Test
    void unCompteBloqueEstRefuse() {
        when(comptes.estBloque(argThat(j -> j != null && uid.equals(j.getSubject())))).thenReturn(Mono.just(true));
        moi().get().uri("/api/routes/history").exchange().expectStatus().isForbidden().expectBody()
                .jsonPath("$.message").isEqualTo("Votre compte est bloqué. Contactez un administrateur.");
        moi().post().uri("/api/routes/search").bodyValue(TUNIS_MARSA).exchange().expectStatus().isForbidden();
        autre().get().uri("/api/routes/history").exchange().expectStatus().isOk();
    }

    /** Une zone de MS5 (score 80) sur le trajet direct, puis MS5 en panne. */
    @Test
    void analyseAvecLesZonesDeMs5() {
        chercher();
        when(zones.zones()).thenReturn(Mono.just(List.of(new Zone("zone-1", 36.84235, 10.2531, 200, 80))));
        moi().post().uri("/api/routes/safe/analyse/" + trajet).exchange().expectStatus().is2xxSuccessful().expectBody()
                .jsonPath("$.safetyScore").isEqualTo(20).jsonPath("$.riskLevel").isEqualTo("HIGH")
                .jsonPath("$.alternativeRoutes.length()").isEqualTo(2);

        when(zones.zones()).thenReturn(Mono.error(new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE)));
        moi().post().uri("/api/routes/safe/analyse/" + trajet).exchange().expectStatus().isEqualTo(503);
    }

    @Test
    void erreursLisibles() {
        moi().get().uri("/api/routes/itineraries/999999999").exchange().expectStatus().isNotFound();
        moi().post().uri("/api/routes/search").bodyValue(Map.of()).exchange().expectStatus().isBadRequest();
        moi().get().uri("/api/routes/safe?from=abc&to=1,2").exchange().expectStatus().isBadRequest();
    }
}
