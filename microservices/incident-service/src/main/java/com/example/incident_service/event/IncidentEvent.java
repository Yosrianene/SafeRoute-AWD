package com.example.incident_service.event;

import com.example.incident_service.model.Incident;

/** Message JSON envoyé pour incident.validated et incident.revoked. */
public record IncidentEvent(
        Long incidentId,
        String type,
        Double latitude,
        Double longitude,
        Integer gravite,
        String date) {

    public static IncidentEvent de(Incident i) {
        return new IncidentEvent(
                i.getId(),
                i.getType().name(),
                i.getLatitude(),
                i.getLongitude(),
                i.getGravite(),
                i.getDate() != null ? i.getDate().toString() : null);
    }
}
