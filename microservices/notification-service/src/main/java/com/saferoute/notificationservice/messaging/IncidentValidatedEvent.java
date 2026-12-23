package com.saferoute.notificationservice.messaging;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * Événement RabbitMQ reçu lorsqu'un incident est validé.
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
