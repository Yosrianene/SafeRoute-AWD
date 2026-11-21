package com.saferoute.routeservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO used when creating or updating an {@code Itinerary}.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ItineraryRequest {

    @NotNull(message = "userId is required")
    private Long userId;

    @NotBlank(message = "name is required")
    private String name;

    @NotBlank(message = "startLocation is required")
    private String startLocation;

    @NotBlank(message = "endLocation is required")
    private String endLocation;

    @NotNull(message = "startLat is required")
    private Double startLat;

    @NotNull(message = "startLng is required")
    private Double startLng;

    @NotNull(message = "endLat is required")
    private Double endLat;

    @NotNull(message = "endLng is required")
    private Double endLng;

    /** Distance in kilometres (optional – can be computed later). */
    private Double distance;

    /** Estimated duration in minutes (optional – can be computed later). */
    private Integer duration;
}
