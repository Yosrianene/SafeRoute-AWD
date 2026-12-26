package com.saferoute.routeservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Response DTO returned when reading a {@code RouteHistory} record.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RouteHistoryResponse {

    private Long id;
    private String userId;
    private Long itineraryId;
    private LocalDateTime traveledAt;
    private Integer durationMinutes;
}
