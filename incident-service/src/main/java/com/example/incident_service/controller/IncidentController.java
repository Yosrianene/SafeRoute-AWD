package com.example.incident_service.controller;

import com.example.incident_service.event.IncidentEventPublisher;
import com.example.incident_service.model.*;
import com.example.incident_service.repository.IncidentRepository;
import javax.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/incidents")
public class IncidentController {

    private final IncidentRepository repo;
    private final IncidentEventPublisher publisher;

    public IncidentController(IncidentRepository repo, IncidentEventPublisher publisher) {
        this.repo = repo;
        this.publisher = publisher;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Incident create(@Valid @RequestBody Incident incident) {
        incident.setId(null);
        incident.setStatus(IncidentStatus.EN_ATTENTE);
        incident.setDate(LocalDateTime.now());
        return repo.save(incident);
    }

    @GetMapping
    public List<Incident> getAll() { return repo.findAll(); }

    @GetMapping("/{id}")
    public ResponseEntity<Incident> getById(@PathVariable Long id) {
        return repo.findById(id).map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // TODO (séance Keycloak) : réserver à ADMIN
    @PutMapping("/{id}/validate")
    public ResponseEntity<Incident> validate(@PathVariable Long id) {
        return repo.findById(id).map(i -> {
            boolean dejaValide = i.getStatus() == IncidentStatus.VALIDE;
            i.setStatus(IncidentStatus.VALIDE);
            Incident saved = repo.save(i);
            if (!dejaValide) {
                publisher.incidentValidated(saved);   // un seul événement par incident
            }
            return ResponseEntity.ok(saved);
        }).orElse(ResponseEntity.notFound().build());
    }

    // TODO (séance Keycloak) : réserver à ADMIN
    @PutMapping("/{id}/reject")
    public ResponseEntity<Incident> reject(@PathVariable Long id) {
        return repo.findById(id).map(i -> {
            i.setStatus(IncidentStatus.REJETE);
            return ResponseEntity.ok(repo.save(i));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repo.existsById(id)) return ResponseEntity.notFound().build();
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/nearby")
    public List<Incident> nearby(@RequestParam double lat,
                                 @RequestParam double lng,
                                 @RequestParam double radius) {
        return repo.findNearby(lat, lng, radius);
    }
}