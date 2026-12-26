package com.saferoute.riskzoneservice.controller;

import com.saferoute.riskzoneservice.config.CompteClient;
import com.saferoute.riskzoneservice.config.SecurityConfig;
import com.saferoute.riskzoneservice.dto.RecomputeResponse;
import com.saferoute.riskzoneservice.dto.ScoreResponse;
import com.saferoute.riskzoneservice.entity.RiskLevel;
import com.saferoute.riskzoneservice.service.RiskZoneService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Checks the security rules without Keycloak: jwt() creates a fake, already-validated token.
 * no token -> 401 | USER on GET -> 200 | USER on recompute -> 403 | ADMIN on recompute -> 200
 */
@WebMvcTest(RiskZoneController.class)
@Import(SecurityConfig.class)
class RiskZoneControllerSecurityTest {

    @Autowired
    MockMvc mvc;

    @MockBean
    RiskZoneService service;

    @MockBean
    CompteClient comptes;

    @MockBean
    JwtDecoder jwtDecoder;   // no call to Keycloak during tests

    private static final SimpleGrantedAuthority USER = new SimpleGrantedAuthority("ROLE_USER");
    private static final SimpleGrantedAuthority ADMIN = new SimpleGrantedAuthority("ROLE_ADMIN");

    @Test
    void noTokenGives401() throws Exception {
        mvc.perform(get("/api/risk-zones")).andExpect(status().isUnauthorized());
    }

    @Test
    void citizenCanListZones() throws Exception {
        when(service.findAll(null)).thenReturn(List.of());
        mvc.perform(get("/api/risk-zones").with(jwt().authorities(USER))).andExpect(status().isOk());
    }

    @Test
    void citizenCanGetScore() throws Exception {
        when(service.scoreAt(anyDouble(), anyDouble()))
                .thenReturn(new ScoreResponse(36.809, 10.140, 100, RiskLevel.ELEVE, "z1"));
        mvc.perform(get("/api/risk-zones/score").param("lat", "36.809").param("lng", "10.140")
                        .with(jwt().authorities(USER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.level").value("ELEVE"));
    }

    @Test
    void invalidLatitudeGives400() throws Exception {
        mvc.perform(get("/api/risk-zones/score").param("lat", "120").param("lng", "10.140")
                        .with(jwt().authorities(USER)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void citizenCannotRecompute() throws Exception {
        mvc.perform(post("/api/risk-zones/recompute").with(jwt().authorities(USER)))
                .andExpect(status().isForbidden());
    }

    @Test
    void blockedAccountGives403() throws Exception {
        when(comptes.estBloque(any())).thenReturn(true);
        mvc.perform(get("/api/risk-zones").with(jwt().authorities(USER))).andExpect(status().isForbidden());
    }

    @Test
    void adminCanRecompute() throws Exception {
        when(service.recompute(any(), any()))
                .thenReturn(new RecomputeResponse(5, 20, false, 0, LocalDateTime.now()));
        mvc.perform(post("/api/risk-zones/recompute").with(jwt().authorities(ADMIN, USER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.zones").value(5));
    }
}
