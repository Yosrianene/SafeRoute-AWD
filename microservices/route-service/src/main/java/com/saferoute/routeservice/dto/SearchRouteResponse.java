package com.saferoute.routeservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/** Response of {@code POST /api/routes/search}: the saved route and the compared options. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SearchRouteResponse {

    private ItineraryResponse itinerary;
    private Integer safetyScore;
    private String riskLevel;
    private List<RouteOptionResponse> options;
}
