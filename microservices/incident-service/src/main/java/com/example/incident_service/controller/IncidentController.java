package com.example.incident_service.controller;

import com.example.incident_service.dto.IncidentRequest;
import com.example.incident_service.model.Incident;
import com.example.incident_service.model.IncidentStatus;
import com.example.incident_service.service.IncidentService;
import javax.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/incidents")
public class IncidentController {

    private final IncidentService service;

    public IncidentController(IncidentService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Incident create(@Valid @RequestBody IncidentRequest request) {
        return service.creer(request);
    }

    @GetMapping
    public List<Incident> getAll() { return service.lister(); }

    @GetMapping("/{id}")
    public ResponseEntity<Incident> getById(@PathVariable Long id) {
        return ResponseEntity.of(service.trouver(id));
    }

    // TODO (séance Keycloak) : réserver à ADMIN
    @PutMapping("/{id}/validate")
    public ResponseEntity<Incident> validate(@PathVariable Long id) {
        return ResponseEntity.of(service.valider(id));
    }

    // TODO (séance Keycloak) : réserver à ADMIN
    @PutMapping("/{id}/reject")
    public ResponseEntity<Incident> reject(@PathVariable Long id) {
        return ResponseEntity.of(service.rejeter(id));
    }

    // TODO (séance Keycloak) : réserver à ADMIN
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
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
}
