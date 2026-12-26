package com.saferoute.riskzoneservice.dto;

import com.fasterxml.jackson.annotation.JsonAlias;

/** One incident as returned by MS2 GET /incidents. We only keep the fields MS5 needs. */
public record Ms2IncidentDto(
        String id,
        String type,
        Double latitude,
        Double longitude,
        @JsonAlias({"gravity", "gravité"}) String gravite,
        @JsonAlias({"dateIncident", "createdAt"}) String date,
        String status
) {
}
