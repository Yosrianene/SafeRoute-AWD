package com.example.incident_service;

import com.example.incident_service.event.OutboxEvent;
import com.example.incident_service.event.OutboxPublisher;
import com.example.incident_service.model.*;
import com.example.incident_service.repository.*;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.amqp.AmqpConnectException;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class IncidentApiTests {

    @Autowired MockMvc mvc;
    @Autowired IncidentRepository incidents;
    @Autowired OutboxEventRepository outbox;
    @Autowired OutboxPublisher publisher;
    @MockBean RabbitTemplate rabbit;

    @BeforeEach
    void vider() {
        outbox.deleteAll();
        incidents.deleteAll();
    }

    private Long incident(IncidentStatus statut) {
        Incident i = new Incident();
        i.setType(IncidentType.ACCIDENT);
        i.setLatitude(36.8);
        i.setLongitude(10.18);
        i.setGravite(3);
        i.setStatus(statut);
        return incidents.save(i).getId();
    }

    private List<String> clesEnAttente() {
        return outbox.findTop100ByOrderByIdAsc().stream().map(OutboxEvent::getRoutingKey).toList();
    }

    @Test
    void creationIgnoreLeStatutEnvoyeParLeClient() throws Exception {
        mvc.perform(post("/api/incidents").contentType(MediaType.APPLICATION_JSON).content(
                "{\"id\":77,\"status\":\"VALIDE\",\"type\":\"ACCIDENT\",\"latitude\":36.8,\"longitude\":10.18,\"gravite\":5}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("EN_ATTENTE"))
                .andExpect(jsonPath("$.date").isNotEmpty());
        assertThat(incidents.count()).isEqualTo(1);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "\"latitude\":36.8,\"longitude\":10.18,\"gravite\":999",
            "\"latitude\":36.8,\"longitude\":10.18,\"gravite\":0",
            "\"latitude\":500,\"longitude\":10.18",
            "\"latitude\":36.8,\"longitude\":-181",
            "\"longitude\":10.18"})
    void donneesInvalidesRefusees(String champs) throws Exception {
        mvc.perform(post("/api/incidents").contentType(MediaType.APPLICATION_JSON)
                .content("{\"type\":\"ACCIDENT\"," + champs + "}")).andExpect(status().isBadRequest());
        assertThat(incidents.count()).isZero();
    }

    @Test
    void descriptionLimiteeA255Caracteres() throws Exception {
        for (int taille : new int[] {255, 256}) {
            mvc.perform(post("/api/incidents").contentType(MediaType.APPLICATION_JSON).content(
                    "{\"type\":\"ACCIDENT\",\"latitude\":1,\"longitude\":1,\"description\":\"" + "x".repeat(taille) + "\"}"))
                    .andExpect(status().is(taille == 255 ? 201 : 400));
        }
    }

    @Test
    void validerDeuxFoisNeCreeQuUnEvenement() throws Exception {
        Long id = incident(IncidentStatus.EN_ATTENTE);
        for (int n = 0; n < 2; n++) {
            mvc.perform(put("/api/incidents/{id}/validate", id))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("VALIDE"));
        }
        assertThat(clesEnAttente()).containsExactly("incident.validated");
        assertThat(incidents.findById(id).orElseThrow().getStatus()).isEqualTo(IncidentStatus.VALIDE);
    }

    @Test
    void rejeterOuSupprimerUnIncidentValidePrevientLesAutresServices() throws Exception {
        mvc.perform(put("/api/incidents/{id}/reject", incident(IncidentStatus.VALIDE)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("REJETE"));
        mvc.perform(delete("/api/incidents/{id}", incident(IncidentStatus.VALIDE))).andExpect(status().isNoContent());
        assertThat(clesEnAttente()).containsExactly("incident.revoked", "incident.revoked");
    }

    @Test
    void rejeterOuSupprimerUnIncidentNonValideNEnvoieRien() throws Exception {
        mvc.perform(put("/api/incidents/{id}/reject", incident(IncidentStatus.EN_ATTENTE))).andExpect(status().isOk());
        mvc.perform(delete("/api/incidents/{id}", incident(IncidentStatus.EN_ATTENTE))).andExpect(status().isNoContent());
        assertThat(clesEnAttente()).isEmpty();
    }

    @Test
    void evenementConserveSiRabbitEstArretePuisRenvoye() throws Exception {
        Long id = incident(IncidentStatus.EN_ATTENTE);
        mvc.perform(put("/api/incidents/{id}/validate", id)).andExpect(status().isOk());

        doThrow(new AmqpConnectException(new RuntimeException("arrete")))
                .when(rabbit).send(any(String.class), any(String.class), any(Message.class));
        publisher.envoyerEnAttente();
        assertThat(clesEnAttente()).containsExactly("incident.validated");

        reset(rabbit);
        publisher.envoyerEnAttente();
        verify(rabbit).send(eq("saferoute.exchange"), eq("incident.validated"),
                argThat((Message m) -> new String(m.getBody()).contains("\"incidentId\":" + id)));
        assertThat(clesEnAttente()).isEmpty();
    }

    @Test
    void proximiteRenvoieLesValidesParDefaut() throws Exception {
        incident(IncidentStatus.EN_ATTENTE);
        incident(IncidentStatus.VALIDE);
        incident(IncidentStatus.REJETE);
        String url = "/api/incidents/nearby?lat=36.8&lng=10.18&radius=5";
        mvc.perform(get(url)).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].status").value("VALIDE"))
                .andExpect(jsonPath("$[0].statut").value("VALIDE"));
        mvc.perform(get(url + "&status=EN_ATTENTE,VALIDE,REJETE")).andExpect(jsonPath("$.length()").value(3));
        mvc.perform(get("/api/incidents/nearby?lat=10&lng=10.18&radius=5")).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void incidentInconnu() throws Exception {
        mvc.perform(get("/api/incidents/9999")).andExpect(status().isNotFound());
        mvc.perform(put("/api/incidents/9999/validate")).andExpect(status().isNotFound());
        mvc.perform(put("/api/incidents/9999/reject")).andExpect(status().isNotFound());
        mvc.perform(delete("/api/incidents/9999")).andExpect(status().isNotFound());
    }
}
