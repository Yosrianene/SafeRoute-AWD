package com.saferoute.riskzoneservice.dto;

import com.saferoute.riskzoneservice.entity.RiskLevel;

/** Answer of GET /risk-zones/score. Contract used by MS3 (Route Service). zoneId = null when no zone matches. */
public record ScoreResponse(
        double lat,
        double lng,
        int riskScore,
        RiskLevel level,
        String zoneId
) {
    public static ScoreResponse safe(double lat, double lng) {
        return new ScoreResponse(lat, lng, 0, RiskLevel.FAIBLE, null);
    }
}
