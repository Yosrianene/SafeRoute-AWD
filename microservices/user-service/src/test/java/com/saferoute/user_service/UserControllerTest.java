package com.saferoute.user_service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests MockMvc des rôles et du blocage (séance 8 : sécurité Keycloak / JWT).
 * - @Transactional : chaque test est annulé à la fin, rien ne reste dans la base user_db.
 * - eureka.client.enabled=false : les tests ne s'inscrivent pas dans Eureka.
 * - L'identité est simulée par un faux token JWT (jwt() de spring-security-test) :
 *     user(uid)  -> token de sujet "uid" avec le rôle USER
 *     admin(uid) -> token de sujet "uid" avec le rôle ADMIN
 *   (le sujet remplace l'ancien en-tête X-User-Id, le rôle remplace X-User-Role)
 */
@SpringBootTest(properties = "eureka.client.enabled=false")
@AutoConfigureMockMvc
@Transactional
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    // keycloakId unique pour ne pas entrer en conflit avec les données existantes
    private String newUid() {
        return "test-" + UUID.randomUUID();
    }

    // Faux token d'un citoyen (rôle USER), sujet = uid
    private RequestPostProcessor user(String uid) {
        return jwt().jwt(j -> j.subject(uid).claim("realm_access", Map.of("roles", List.of("USER"))));
    }

    // Faux token d'un administrateur (rôle ADMIN), sujet = uid
    private RequestPostProcessor admin(String uid) {
        return jwt().jwt(j -> j.subject(uid).claim("realm_access", Map.of("roles", List.of("ADMIN"))));
    }

    private String registerBody(String email) {
        return """
				{"firstName":"Test","lastName":"User","email":"%s","city":"Tunis","preferredMode":"MARCHE","avoidNight":false}
				""".formatted(email);
    }

    private void register(String uid) throws Exception {
        mockMvc.perform(post("/api/users/register")
                        .with(user(uid))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody(uid + "@test.tn")))
                .andExpect(status().isCreated());
    }

    @Test
    void register_201_puis_409_si_deja_inscrit() throws Exception {
        String uid = newUid();

        mockMvc.perform(post("/api/users/register")
                        .with(user(uid))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody(uid + "@test.tn")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.keycloakId").value(uid))
                .andExpect(jsonPath("$.role").value("USER"))
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        mockMvc.perform(post("/api/users/register")
                        .with(user(uid))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody(uid + "@test.tn")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void liste_des_utilisateurs_reservee_aux_admins() throws Exception {
        // Un simple USER est refusé (403)
        mockMvc.perform(get("/api/users").with(user(newUid())))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        // Un ADMIN obtient la liste (200)
        mockMvc.perform(get("/api/users").with(admin("admin-test")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    void bloquer_puis_debloquer_un_utilisateur() throws Exception {
        String uid = newUid();
        register(uid);

        // L'admin bloque l'utilisateur
        mockMvc.perform(put("/api/users/{id}/block", uid)
                        .with(admin("admin-test")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("BLOCKED"));

        // L'utilisateur bloqué ne peut plus voir son profil
        mockMvc.perform(get("/api/users/me").with(user(uid)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Votre compte est bloqué. Contactez un administrateur."));

        // L'admin le débloque
        mockMvc.perform(put("/api/users/{id}/unblock", uid)
                        .with(admin("admin-test")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        // L'utilisateur a de nouveau accès à son profil
        mockMvc.perform(get("/api/users/me").with(user(uid)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.keycloakId").value(uid));
    }

    @Test
    void contacts_proprietaire_200_autre_utilisateur_403_admin_200_inconnu_404() throws Exception {
        String uid = newUid();
        register(uid);

        // Le propriétaire voit ses contacts
        mockMvc.perform(get("/api/users/{id}/contacts", uid).with(user(uid)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());

        // Un autre utilisateur est refusé
        mockMvc.perform(get("/api/users/{id}/contacts", uid).with(user("autre-user")))
                .andExpect(status().isForbidden());

        // Un admin peut les voir
        mockMvc.perform(get("/api/users/{id}/contacts", uid).with(admin("admin-test")))
                .andExpect(status().isOk());

        // Utilisateur inconnu : 404 pour un admin
        mockMvc.perform(get("/api/users/{id}/contacts", "inconnu-xyz").with(admin("admin-test")))
                .andExpect(status().isNotFound());
    }

    @Test
    void ajouter_un_contact_201_sans_nom_400_puis_supprimer_204() throws Exception {
        String uid = newUid();
        register(uid);

        // Ajout valide : 201
        mockMvc.perform(post("/api/users/me/contacts")
                        .with(user(uid))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Ali\",\"phone\":\"20123456\",\"relation\":\"Frere\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Ali"))
                .andExpect(jsonPath("$.phone").value("20123456"));

        // Sans nom : 400
        mockMvc.perform(post("/api/users/me/contacts")
                        .with(user(uid))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"20123456\"}"))
                .andExpect(status().isBadRequest());

        // Le contact apparait dans la liste du propriétaire
        mockMvc.perform(get("/api/users/{id}/contacts", uid).with(user(uid)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        // Suppression d'un contact inexistant : 404
        mockMvc.perform(delete("/api/users/me/contacts/{contactId}", 999999L).with(user(uid)))
                .andExpect(status().isNotFound());
    }

    @Test
    void page_accueil_200_avec_role_et_nombre_de_contacts() throws Exception {
        String uid = newUid();
        register(uid);

        mockMvc.perform(get("/api/users/me/home").with(user(uid)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("USER"))
                .andExpect(jsonPath("$.emergencyContactCount").value(0));
    }
}
