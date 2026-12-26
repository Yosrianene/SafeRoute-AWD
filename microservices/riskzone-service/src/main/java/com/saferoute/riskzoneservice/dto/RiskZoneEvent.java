package com.saferoute.riskzoneservice.dto;

import com.saferoute.riskzoneservice.entity.RiskLevel;
import com.saferoute.riskzoneservice.entity.RiskZone;
import java.time.Instant;
import java.util.UUID;

/**
 * RabbitMQ message published by MS5 (routing keys riskzone.created / updated / removed).
 * This is the contract with the other services: do not rename a field without telling the team.
 *
 * @param eventId       unique: lets a consumer ignore a message received twice
 * @param eventType     same value as the routing key
 * @param riskScore     0 (safe) to 100 (dangerous); 0 when the zone is removed
 * @param level         FAIBLE, MOYEN or ELEVE; null when the zone is removed
 * @param previousLevel level before this change; null when the zone is new
 * @param occurredAt    ISO-8601, UTC
 */
public record RiskZoneEvent(
        String eventId,
        String eventType,
        String zoneId,
        double latitude,
        double longitude,
        double radiusMeters,
        int riskScore,
        RiskLevel level,
        RiskLevel previousLevel,
        int incidentCount,
        String occurredAt
) {
    public static RiskZoneEvent changed(String eventType, RiskZone zone, RiskLevel previousLevel, Instant now) {
        return new RiskZoneEvent(UUID.randomUUID().toString(), eventType, zone.getId(),
                zone.getCenter().getY(), zone.getCenter().getX(), zone.getRadiusMeters(),
                zone.getRiskScore(), zone.getLevel(), previousLevel, zone.getIncidentCount(), now.toString());
    }

    public static RiskZoneEvent removed(String eventType, RiskZone zone, Instant now) {
        return new RiskZoneEvent(UUID.randomUUID().toString(), eventType, zone.getId(),
                zone.getCenter().getY(), zone.getCenter().getX(), zone.getRadiusMeters(),
                0, null, zone.getLevel(), 0, now.toString());
    }
}
