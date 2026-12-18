package com.saferoute.routeservice.entity;

/**
 * Risk level enumeration for a SafeRoute safety analysis.
 */
public enum RiskLevel {
    LOW,
    MEDIUM,
    HIGH;

    /**
     * Maps a 0-100 safety score to a {@link RiskLevel}.
     */
    public static RiskLevel fromSafetyScore(int safetyScore) {
        if (safetyScore >= 70) return LOW;
        if (safetyScore >= 40) return MEDIUM;
        return HIGH;
    }
}
