package com.saferoute.sos.controller;

import com.saferoute.sos.client.dto.UserEmergencyContactDto;
import com.saferoute.sos.dto.CreateEmergencyContactRequest;
import com.saferoute.sos.dto.CreateSosRequest;
import com.saferoute.sos.entity.EmergencyContact;
import com.saferoute.sos.entity.SosAlert;
import com.saferoute.sos.service.EmergencyContactService;
import com.saferoute.sos.service.SosService;
import com.saferoute.sos.service.UserIntegrationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import javax.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

/**
 * Module complémentaire à MS1 (User Service).
 * La gestion officielle des contacts d'urgence appartient à MS1 (/api/users/me/contacts).
 * MS4 consulte MS1 via OpenFeign (JWT relay) et conserve un cache local uniquement en repli hors-ligne.
 */
@RestController
@RequestMapping({"/emergency", "/api/emergency"})
@Tag(
        name = "Module Emergency (Intégration MS1 & Repli local)",
        description = "Alias SOS et lecture des contacts d'urgence via MS1 (user-service) avec repli local de secours"
)
public class EmergencyController {

    private final SosService sosService;
    private final EmergencyContactService emergencyContactService;
    private final UserIntegrationService userIntegrationService;

    public EmergencyController(
            SosService sosService,
            EmergencyContactService emergencyContactService,
            UserIntegrationService userIntegrationService) {
        this.sosService = sosService;
        this.emergencyContactService = emergencyContactService;
        this.userIntegrationService = userIntegrationService;
    }

    @PostMapping("/sos")
    @Operation(summary = "Permettre à un citoyen d'envoyer une alerte SOS", description = "Alias direct vers le déclenchement d'alerte SOS")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Alerte SOS créée",
                    headers = @Header(name = "Location", description = "URI de l'alerte créée", schema = @Schema(type = "string"))),
            @ApiResponse(responseCode = "400", description = "Données invalides (Problem Details)")
    })
    public ResponseEntity<SosAlert> sendSos(
            @Valid @RequestBody CreateSosRequest request,
            @RequestHeader(value = "X-User-Id", required = false) Long headerUserId) {
        SosAlert alert = sosService.triggerAlert(request, headerUserId);
        URI location = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/sos/{id}")
                .buildAndExpand(alert.getId())
                .toUri();
        return ResponseEntity.created(location).body(alert);
    }

    @GetMapping("/contacts")
    @Operation(
            summary = "Consulter les contacts d'urgence (MS1 prioritaire, repli local)",
            description = "Interroge d'abord MS1 (user-service: GET /api/users/{keycloakId}/contacts) via OpenFeign, puis bascule sur le cache local si MS1 est hors-ligne."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Liste des contacts retournée")
    })
    public ResponseEntity<List<UserEmergencyContactDto>> getContacts(
            @RequestHeader(value = "X-User-Id", required = false) Long headerUserId,
            @Parameter(description = "Identifiant utilisateur en mode démo local")
            @RequestParam(value = "userId", required = false) Long paramUserId) {
        Long userId = (headerUserId != null) ? headerUserId : paramUserId;
        String keycloakId = extractCurrentKeycloakId();
        return ResponseEntity.ok(userIntegrationService.resolveWithSource(keycloakId, userId).contacts());
    }

    @PostMapping("/contacts")
    @Operation(
            summary = "[Repli local] Ajouter un contact de secours hors-ligne",
            description = "Cache de secours MS4 lorsque MS1 (user-service) n'est pas disponible. En mode intégré, utiliser MS1 POST /api/users/me/contacts."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Contact de secours créé",
                    headers = @Header(name = "Location", description = "URI du contact créé", schema = @Schema(type = "string"))),
            @ApiResponse(responseCode = "400", description = "Données de contact invalides (Problem Details)")
    })
    public ResponseEntity<EmergencyContact> addContact(
            @Valid @RequestBody CreateEmergencyContactRequest request,
            @RequestHeader(value = "X-User-Id", required = false) Long headerUserId) {
        EmergencyContact saved = emergencyContactService.addContact(request, headerUserId);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(saved.getId())
                .toUri();
        return ResponseEntity.created(location).body(saved);
    }

    @DeleteMapping("/contacts/{id}")
    @Operation(
            summary = "[Repli local] Supprimer un contact de secours hors-ligne",
            description = "Supprime un contact du cache local de secours MS4. En mode intégré, utiliser MS1 DELETE /api/users/me/contacts/{id}."
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Contact supprimé"),
            @ApiResponse(responseCode = "404", description = "Contact introuvable")
    })
    public ResponseEntity<Void> deleteContact(
            @Parameter(description = "ID du contact local") @PathVariable Long id) {
        emergencyContactService.deleteContact(id);
        return ResponseEntity.noContent().build();
    }

    private String extractCurrentKeycloakId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken jwtAuth) {
            return jwtAuth.getToken().getSubject();
        }
        return null;
    }
}
