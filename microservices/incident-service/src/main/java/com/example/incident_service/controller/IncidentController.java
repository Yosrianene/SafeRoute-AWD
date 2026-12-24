package com.example.incident_service.controller;

import com.example.incident_service.dto.IncidentRequest;
import com.example.incident_service.model.Incident;
import com.example.incident_service.model.IncidentStatus;
import com.example.incident_service.service.IncidentService;
import javax.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.Collection;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/incidents")
public class IncidentController {

    private final IncidentService service;

    public IncidentController(IncidentService service) {
        this.service = service;
    }

    /** L'auteur est l'utilisateur connecté (sujet du token), jamais une valeur envoyée par le client. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Incident create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody IncidentRequest request) {
        return service.creer(request, jwt.getSubject());
    }

    @GetMapping
    public List<Incident> getAll() { return service.lister(); }

    @GetMapping("/{id}")
    public ResponseEntity<Incident> getById(@PathVariable Long id) {
        return ResponseEntity.of(service.trouver(id));
    }

    /** Réservé à ADMIN. */
    @PutMapping("/{id}/validate")
    public ResponseEntity<Incident> validate(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        exigerAdmin(jwt);
        return ResponseEntity.of(service.valider(id));
    }

    /** Réservé à ADMIN. */
    @PutMapping("/{id}/reject")
    public ResponseEntity<Incident> reject(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        exigerAdmin(jwt);
        return ResponseEntity.of(service.rejeter(id));
    }

    /** Réservé à ADMIN. */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        exigerAdmin(jwt);
        return service.supprimer(id)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    /** Par défaut, seuls les incidents validés ; ?status=EN_ATTENTE,VALIDE pour élargir. */
    @GetMapping("/nearby")
    public List<Incident> nearby(@RequestParam double lat,
                                 @RequestParam double lng,
                                 @RequestParam double radius,
                                 @RequestParam(defaultValue = "VALIDE") List<IncidentStatus> status) {
        return service.aProximite(lat, lng, radius, status);
    }

    /** 403 si le token n'a pas le rôle ADMIN (claim realm_access.roles de Keycloak). */
    private static void exigerAdmin(Jwt jwt) {
        Map<String, Object> acces = jwt.getClaimAsMap("realm_access");
        Object roles = acces == null ? null : acces.get("roles");
        if (!(roles instanceof Collection<?> liste) || !liste.contains("ADMIN")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Action réservée aux administrateurs");
        }
    }
}
