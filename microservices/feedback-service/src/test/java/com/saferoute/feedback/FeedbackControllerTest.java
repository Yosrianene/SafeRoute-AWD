package com.saferoute.feedback;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests de l'API /api/feedbacks (MS6).
 * - MockMvc : appels HTTP simulés, sans démarrer de vrai serveur.
 * - jwt() (spring-security-test) : faux token, sans Keycloak, avec le rôle voulu.
 * - @Transactional : chaque test est annulé à la fin.
 * - Profil "test" : base H2 en mémoire (src/test/resources/application-test.properties), sans MySQL.
 * - Eureka et la vérification des cibles (MS2/MS3/MS5) sont désactivés.
 */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
@Transactional
class FeedbackControllerTest {

    @Autowired
    private MockMvc mvc;

    private static RequestPostProcessor citoyen(String id) {
        return jwt().jwt(j -> j.subject(id)).authorities(new SimpleGrantedAuthority("ROLE_USER"));
    }

    private static RequestPostProcessor admin() {
        return jwt().jwt(j -> j.subject("admin-test")).authorities(
                new SimpleGrantedAuthority("ROLE_USER"), new SimpleGrantedAuthority("ROLE_ADMIN"));
    }

    private static String avis(String cible, int note) {
        return """
                {"typeCible":"INCIDENT","cibleId":"%s","note":%d,"commentaire":"Test"}""".formatted(cible, note);
    }

    private static String cible() {
        return "T-" + UUID.randomUUID().toString().substring(0, 8);
    }

    /** Crée un avis et renvoie son id. */
    private long creer(String user, String cible, int note) throws Exception {
        String json = mvc.perform(post("/api/feedbacks").with(citoyen(user))
                        .contentType(MediaType.APPLICATION_JSON).content(avis(cible, note)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(json, "$.id")).longValue();
    }

    @Test
    void creerUnAvis_renvoie201_etLocation() throws Exception {
        mvc.perform(post("/api/feedbacks").with(citoyen("u1"))
                        .contentType(MediaType.APPLICATION_JSON).content(avis(cible(), 4)))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.note").value(4))
                .andExpect(jsonPath("$.userId").value("u1"));
    }

    @Test
    void noteHorsLimites_renvoie400() throws Exception {
        mvc.perform(post("/api/feedbacks").with(citoyen("u1"))
                        .contentType(MediaType.APPLICATION_JSON).content(avis(cible(), 6)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.note").exists());
    }

    @Test
    void deuxiemeAvisSurLaMemeCible_renvoie409() throws Exception {
        String c = cible();
        creer("u1", c, 4);
        mvc.perform(post("/api/feedbacks").with(citoyen("u1"))
                        .contentType(MediaType.APPLICATION_JSON).content(avis(c, 5)))
                .andExpect(status().isConflict());
    }

    @Test
    void modifierLAvisDUnAutre_renvoie403() throws Exception {
        long id = creer("u1", cible(), 4);
        mvc.perform(put("/api/feedbacks/" + id).with(citoyen("u2"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"note\":1,\"commentaire\":\"x\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void lAuteurModifieSonAvis_renvoie200() throws Exception {
        long id = creer("u1", cible(), 4);
        mvc.perform(put("/api/feedbacks/" + id).with(citoyen("u1"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"note\":5,\"commentaire\":\"mieux\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.note").value(5));
    }

    @Test
    void unAdminSupprimeNImporteQuelAvis_renvoie204() throws Exception {
        long id = creer("u1", cible(), 3);
        mvc.perform(delete("/api/feedbacks/" + id).with(admin()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/feedbacks/" + id).with(citoyen("u1")))
                .andExpect(status().isNotFound());
    }

    @Test
    void liste_contenuEtPagination() throws Exception {
        String c = cible();
        creer("u1", c, 5);
        mvc.perform(get("/api/feedbacks").param("cibleId", c).with(citoyen("u1")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].cibleId").value(c))
                .andExpect(jsonPath("$.page.totalElements").value(1));
    }

    @Test
    void sansToken_renvoie401() throws Exception {
        mvc.perform(get("/api/feedbacks"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void statistiques_moyenneEtNombre() throws Exception {
        String c = cible();
        creer("u1", c, 4);
        creer("u2", c, 2);
        mvc.perform(get("/api/feedbacks/stats").param("cibleId", c).with(citoyen("u1")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value(2))
                .andExpect(jsonPath("$.moyenne").value(3.0));
    }
}
