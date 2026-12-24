package com.saferoute.routeservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Result of an off-route deviation check for an itinerary.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeviationCheckResponse {
    private Long itineraryId;
    private boolean deviated;
    private double distanceFromRouteMeters;
    private double thresholdMeters;
    private String recommendation;
}
