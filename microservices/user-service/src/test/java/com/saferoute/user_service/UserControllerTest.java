package com.saferoute.user_service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests MockMvc des rôles et du blocage.
 * - @Transactional : chaque test est annulé à la fin, rien ne reste dans la base user_db.
 * - eureka.client.enabled=false : les tests ne s'inscrivent pas dans Eureka.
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

	private String registerBody(String email) {
		return """
				{"firstName":"Test","lastName":"User","email":"%s","city":"Tunis","preferredMode":"MARCHE","avoidNight":false}
				""".formatted(email);
	}

	private void register(String uid) throws Exception {
		mockMvc.perform(post("/api/users/register")
						.header("X-User-Id", uid)
						.contentType(MediaType.APPLICATION_JSON)
						.content(registerBody(uid + "@test.tn")))
				.andExpect(status().isCreated());
	}

	@Test
	void register_201_puis_409_si_deja_inscrit() throws Exception {
		String uid = newUid();

		mockMvc.perform(post("/api/users/register")
						.header("X-User-Id", uid)
						.contentType(MediaType.APPLICATION_JSON)
						.content(registerBody(uid + "@test.tn")))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.keycloakId").value(uid))
				.andExpect(jsonPath("$.role").value("USER"))
				.andExpect(jsonPath("$.status").value("ACTIVE"));

		mockMvc.perform(post("/api/users/register")
						.header("X-User-Id", uid)
						.contentType(MediaType.APPLICATION_JSON)
						.content(registerBody(uid + "@test.tn")))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.status").value(409))
				.andExpect(jsonPath("$.message").exists());
	}

	@Test
	void liste_des_utilisateurs_reservee_aux_admins() throws Exception {
		mockMvc.perform(get("/api/users"))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.status").value(403));

		mockMvc.perform(get("/api/users").header("X-User-Role", "ADMIN"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$").isArray());
	}

	@Test
	void bloquer_puis_debloquer_un_utilisateur() throws Exception {
		String uid = newUid();
		register(uid);

		// L'admin bloque l'utilisateur
		mockMvc.perform(put("/api/users/{id}/block", uid)
						.header("X-User-Id", "admin-test")
						.header("X-User-Role", "ADMIN"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("BLOCKED"));

		// L'utilisateur bloqué ne peut plus voir son profil
		mockMvc.perform(get("/api/users/me").header("X-User-Id", uid))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message").value("Votre compte est bloqué. Contactez un administrateur."));

		// L'admin le débloque
		mockMvc.perform(put("/api/users/{id}/unblock", uid)
						.header("X-User-Role", "ADMIN"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("ACTIVE"));

		// L'utilisateur a de nouveau accès à son profil
		mockMvc.perform(get("/api/users/me").header("X-User-Id", uid))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.keycloakId").value(uid));
	}
}
