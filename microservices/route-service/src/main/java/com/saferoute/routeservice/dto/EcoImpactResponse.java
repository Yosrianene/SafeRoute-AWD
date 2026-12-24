package com.saferoute.routeservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Eco-mobility and cost estimation for an itinerary by transport mode.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EcoImpactResponse {
    private Long itineraryId;
    private String mode;
    private double distanceKm;
    private double fuelLiters;
    private double estimatedCostTnd;
    private double co2Kg;
    private double co2SavedKg;
    private int caloriesBurned;
    private String summary;
}
