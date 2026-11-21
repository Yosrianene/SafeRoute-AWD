package com.saferoute.routeservice.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Request DTO used when recording a new route-history entry.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RouteHistoryRequest {

    @NotNull(message = "userId is required")
    private Long userId;

    @NotNull(message = "itineraryId is required")
    private Long itineraryId;

    /** Timestamp when the journey took place (defaults to now if null). */
    private LocalDateTime traveledAt;

    /** Actual travel duration in minutes. */
    private Integer durationMinutes;
}
