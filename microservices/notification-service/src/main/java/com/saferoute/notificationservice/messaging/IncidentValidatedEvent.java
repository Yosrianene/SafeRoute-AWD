package com.saferoute.notificationservice.messaging;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * Incident validé par MS2, publié par MS5 (incident.located) avec l'identifiant de sa zone.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IncidentValidatedEvent {

    private String eventId;
    private Long incidentId;
    private String zone;
    private String title;
    private String description;
    private String severity;
    private Instant occurredAt;
}
