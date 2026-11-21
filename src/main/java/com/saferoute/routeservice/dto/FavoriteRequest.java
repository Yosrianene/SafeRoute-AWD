package com.saferoute.routeservice.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO used when adding an itinerary to a user's favorites.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FavoriteRequest {

    @NotNull(message = "userId is required")
    private Long userId;

    @NotNull(message = "itineraryId is required")
    private Long itineraryId;

    /** Optional display label for this favorite. */
    private String name;
}
