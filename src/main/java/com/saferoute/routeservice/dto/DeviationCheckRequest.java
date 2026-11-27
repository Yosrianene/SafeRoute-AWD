package com.saferoute.routeservice.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request payload to check whether a GPS position has deviated from an itinerary.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeviationCheckRequest {
    @NotNull(message = "lat is required")
    private Double lat;

    @NotNull(message = "lng is required")
    private Double lng;

    private Double thresholdMeters;
}
