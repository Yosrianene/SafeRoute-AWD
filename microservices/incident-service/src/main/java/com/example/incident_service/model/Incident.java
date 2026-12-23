package com.example.incident_service.model;

import com.example.incident_service.model.IncidentStatus;
import com.example.incident_service.model.IncidentType;
import javax.persistence.*;
import javax.validation.constraints.NotNull;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Data
public class Incident {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull @Enumerated(EnumType.STRING)
    private IncidentType type;

    private String description;

    @NotNull private Double latitude;
    @NotNull private Double longitude;

    private Integer gravite;

    @Enumerated(EnumType.STRING)
    private IncidentStatus status = IncidentStatus.EN_ATTENTE;

    private LocalDateTime date = LocalDateTime.now();

    private String userId;

    /** Copie de status dans le JSON : feedback-service lit le champ "statut". */
    public IncidentStatus getStatut() { return status; }
}