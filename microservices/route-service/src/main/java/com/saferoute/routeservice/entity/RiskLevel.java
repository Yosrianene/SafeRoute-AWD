package com.saferoute.routeservice.entity;

/**
 * Risk level enumeration for a SafeRoute safety analysis.
 */
public enum RiskLevel {
    LOW,
    MEDIUM,
    HIGH;

    /**
     * Maps a 0-100 safety score to a {@link RiskLevel}, with the thresholds of MS5
     * (zone score 34 = MOYEN, 67 = ELEVE).
     */
    public static RiskLevel fromSafetyScore(int safetyScore) {
        if (safetyScore > 66) return LOW;
        if (safetyScore > 33) return MEDIUM;
        return HIGH;
    }
}
