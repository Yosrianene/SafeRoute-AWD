package com.saferoute.notificationservice.messaging;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Événement publié par MS5 (riskzone-service) sur "saferoute.exchange" :
 * riskzone.created, riskzone.updated ou riskzone.removed.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RiskZoneEvent {

    private String eventId;
    private String eventType;
    private String zoneId;
    private int riskScore;
    /** FAIBLE, MOYEN ou ELEVE ; null si la zone n'existe plus. */
    private String level;
    /** null si la zone est nouvelle. */
    private String previousLevel;
    private int incidentCount;
}
