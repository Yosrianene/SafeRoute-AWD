package com.saferoute.routeservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** One candidate route with its safety score (0 = dangerous, 100 = safe). */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RouteOptionResponse {

    private String label;
    private Double distanceKm;
    private Integer durationMinutes;
    private Integer safetyScore;
    /** LOW, MEDIUM or HIGH. */
    private String riskLevel;
    /** True for the safest option. */
    private boolean recommended;
}
