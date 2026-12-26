package com.saferoute.riskzoneservice.dto;

import com.saferoute.riskzoneservice.entity.ValidatedIncident;
import java.time.Instant;

/**
 * RabbitMQ message "incident.located": an incident validated by MS2, completed with its zone.
 * Same fields as IncidentValidatedEvent in MS7, which warns the users who follow the zone.
 *
 * @param eventId always the same for one incident, so MS7 ignores a message received twice
 */
public record LocatedIncidentEvent(
        String eventId,
        String incidentId,
        String zone,
        String title,
        String description,
        String severity,
        String occurredAt
) {
    public static LocatedIncidentEvent of(ValidatedIncident incident, String zoneId, Instant now) {
        return new LocatedIncidentEvent("incident-located-" + incident.getIncidentId(), incident.getIncidentId(), zoneId,
                label(incident.getType()), "Gravité " + incident.getGravity() + "/5, dans une zone que vous suivez.",
                severity(incident.getGravity()), now.toString());
    }

    private static String label(String type) {
        if (type == null || type.isBlank()) {
            return "Incident";
        }
        if ("ECLAIRAGE_DEFAILLANT".equals(type)) {
            return "Éclairage défaillant";
        }
        return type.charAt(0) + type.substring(1).toLowerCase().replace('_', ' ');
    }

    private static String severity(int gravity) {
        return switch (gravity) {
            case 5 -> "CRITICAL";
            case 4 -> "HIGH";
            case 3 -> "NORMAL";
            default -> "LOW";
        };
    }
}
