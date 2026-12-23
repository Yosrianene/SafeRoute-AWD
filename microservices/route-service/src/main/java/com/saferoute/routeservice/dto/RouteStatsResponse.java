package com.saferoute.routeservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Aggregated travel statistics for a user computed from itineraries and route history.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RouteStatsResponse {
    private String userId;
    private int totalTrips;
    private int savedItinerariesCount;
    private double totalDistanceKm;
    private int totalDurationMinutes;
    private double averageDistanceKm;
    private double averageDurationMinutes;
    private String mostFrequentDestination;
}
