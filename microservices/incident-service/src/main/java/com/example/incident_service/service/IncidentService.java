package com.example.incident_service.service;

import com.example.incident_service.config.RabbitConfig;
import com.example.incident_service.dto.IncidentRequest;
import com.example.incident_service.event.IncidentEvent;
import com.example.incident_service.event.OutboxEvent;
import com.example.incident_service.model.Incident;
import com.example.incident_service.model.IncidentStatus;
import com.example.incident_service.repository.IncidentRepository;
import com.example.incident_service.repository.OutboxEventRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class IncidentService {

    private final IncidentRepository repo;
    private final OutboxEventRepository outbox;
    private final ObjectMapper json;

    public IncidentService(IncidentRepository repo, OutboxEventRepository outbox, ObjectMapper json) {
        this.repo = repo;
        this.outbox = outbox;
        this.json = json;
    }

    public Incident creer(IncidentRequest r, String userId) {
        Incident i = new Incident();   // statut EN_ATTENTE et date du jour par défaut
        i.setType(r.type());
        i.setDescription(r.description());
        i.setLatitude(r.latitude());
        i.setLongitude(r.longitude());
        i.setGravite(r.gravite());
        i.setUserId(userId);
        return repo.save(i);
    }

    @Transactional(readOnly = true)
    public List<Incident> lister() { return repo.findAll(); }

    @Transactional(readOnly = true)
    public Optional<Incident> trouver(Long id) { return repo.findById(id); }

    @Transactional(readOnly = true)
    public List<Incident> aProximite(double lat, double lng, double rayonKm, List<IncidentStatus> statuts) {
        return repo.findNearby(lat, lng, rayonKm, statuts.stream().map(Enum::name).toList());
    }

    public Optional<Incident> valider(Long id) {
        return repo.findById(id).map(i -> {
            if (i.getStatus() != IncidentStatus.VALIDE) {
                i.setStatus(IncidentStatus.VALIDE);
                enregistrer(RabbitConfig.ROUTING_KEY_VALIDATED, i);
            }
            return i;
        });
    }

    public Optional<Incident> rejeter(Long id) {
        return repo.findById(id).map(i -> {
            revoquerSiValide(i);
            i.setStatus(IncidentStatus.REJETE);
            return i;
        });
    }

    public boolean supprimer(Long id) {
        return repo.findById(id).map(i -> {
            revoquerSiValide(i);
            repo.delete(i);
            return true;
        }).orElse(false);
    }

    private void revoquerSiValide(Incident i) {
        if (i.getStatus() == IncidentStatus.VALIDE) {
            enregistrer(RabbitConfig.ROUTING_KEY_REVOKED, i);
        }
    }

    /** Même transaction que le changement de statut : l'un ne va pas sans l'autre. */
    private void enregistrer(String routingKey, Incident i) {
        try {
            outbox.save(new OutboxEvent(routingKey, json.writeValueAsString(IncidentEvent.de(i))));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Evenement non serialisable pour l'incident " + i.getId(), e);
        }
    }
}
