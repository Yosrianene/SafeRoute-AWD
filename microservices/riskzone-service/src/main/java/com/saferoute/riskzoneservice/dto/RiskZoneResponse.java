package com.saferoute.riskzoneservice.dto;

import com.saferoute.riskzoneservice.entity.RiskLevel;
import com.saferoute.riskzoneservice.entity.RiskZone;

import java.time.LocalDateTime;

/**
 * What the API returns for a zone. We expose latitude/longitude as separate named fields
 * so the front never has to remember the GeoJSON [lng, lat] order.
 */
public record RiskZoneResponse(
        String id,
        double latitude,
        double longitude,
        double radiusMeters,
        int riskScore,
        int incidentCount,
        RiskLevel level,
        LocalDateTime lastUpdated
) {
    public static RiskZoneResponse from(RiskZone zone) {
        return new RiskZoneResponse(
                zone.getId(),
                zone.getCenter().getY(),   // Y = latitude
                zone.getCenter().getX(),   // X = longitude
                zone.getRadiusMeters(),
                zone.getRiskScore(),
                zone.getIncidentCount(),
                zone.getLevel(),
                zone.getLastUpdated());
    }
}
