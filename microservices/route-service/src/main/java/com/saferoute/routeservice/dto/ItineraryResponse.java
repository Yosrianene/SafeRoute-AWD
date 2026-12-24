package com.saferoute.routeservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Response DTO returned when reading an {@code Itinerary}.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ItineraryResponse {

    private Long id;
    private String userId;
    private String name;
    private String startLocation;
    private String endLocation;
    private Double startLat;
    private Double startLng;
    private Double endLat;
    private Double endLng;
    private Double distance;
    private Integer duration;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
