package com.saferoute.riskzoneservice.dto;

import com.fasterxml.jackson.annotation.JsonAlias;

/**
 * RabbitMQ message published by MS2 for incident.validated and incident.revoked:
 * {"incidentId":42,"type":"ACCIDENT","latitude":36.809,"longitude":10.14,"gravite":4,"date":"2026-11-20T08:30:00"}
 *
 * Fields are Strings on purpose: Jackson accepts 42 or "42", 4 or "HIGH", a date or a date-time.
 * Unknown extra fields are ignored.
 */
public record IncidentEvent(
        String incidentId,
        String type,
        Double latitude,
        Double longitude,
        @JsonAlias({"gravity", "gravité"}) String gravite,
        String date
) {
}
