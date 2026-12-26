package com.saferoute.riskzoneservice.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * All the "riskzone.*" settings of application.yml, loaded into one Java object.
 * Changing a threshold = change the YAML, no code change.
 */
@ConfigurationProperties(prefix = "riskzone")
public record RiskProperties(
        double cellSizeDegrees,
        double radiusMarginMeters,
        double minRadiusMeters,
        double scoreCap,
        int mediumThreshold,
        int highThreshold,
        int recentDays,
        int mediumDays,
        double scoreSearchRadiusMeters,
        Rabbit rabbit
) {
    public record Rabbit(String exchange, String queue, String deadLetterQueue) {
    }
}
