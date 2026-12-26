package com.saferoute.riskzoneservice.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * MS5's OWN copy of an incident validated by MS2 (collection "validated_incidents").
 * "One database per microservice": MS5 never reads MS2's MySQL. Thanks to this copy,
 * MS5 still works when MS2 is down.
 */
@Document(collection = "validated_incidents")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ValidatedIncident {

    /** = the incident id in MS2, so receiving the same event twice just overwrites (idempotent). */
    @Id
    private String incidentId;

    private String type;

    private double latitude;

    private double longitude;

    /** Normalised gravity weight 1..5 (see RiskCalculator.gravityWeight). */
    private int gravity;

    private LocalDateTime date;

    /** RABBITMQ or MS2_SYNC: where this copy came from. */
    private String source;
}
