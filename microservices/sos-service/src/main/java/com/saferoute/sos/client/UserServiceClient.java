package com.saferoute.sos.client;

import com.saferoute.sos.client.dto.UserEmergencyContactDto;
import com.saferoute.sos.config.FeignAuthConfig;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;
import java.util.Map;

/**
 * Client OpenFeign (Communication Synchrone - S6) vers MS1 (User Service - Foued).
 * Résolution dynamique via Eureka (service ID: "user-service") avec relais automatique du JWT.
 * Contrat exact MS1 :
 *   - GET /api/users/{keycloakId}
 *   - GET /api/users/{keycloakId}/contacts
 */
@FeignClient(
        name = "user-service",
        url = "${saferoute.clients.user-service.url:}",
        path = "/api/users",
        configuration = FeignAuthConfig.class
)
public interface UserServiceClient {

    @GetMapping("/{id}")
    Map<String, Object> getUserById(@PathVariable("id") String keycloakId);

    @GetMapping("/{id}/contacts")
    List<UserEmergencyContactDto> getEmergencyContactsByUserId(@PathVariable("id") String keycloakId);
}
