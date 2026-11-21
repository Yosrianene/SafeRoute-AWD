package com.saferoute.routeservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Response DTO returned when reading a {@code SafeRoute} analysis.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SafeRouteResponse {

    private Long id;
    private Long itineraryId;

    /** Safety score from 0 (very dangerous) to 100 (very safe). */
    private Integer safetyScore;

    /** Risk level: LOW, MEDIUM, or HIGH. */
    private String riskLevel;

    /** List of alternative route suggestions. */
    private List<String> alternativeRoutes;

    private LocalDateTime analyzedAt;
}
