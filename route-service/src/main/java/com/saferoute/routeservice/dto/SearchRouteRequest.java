package com.saferoute.routeservice.dto;

import javax.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request body of {@code POST /api/routes/search} (departure → arrival).
 * The user is identified by the {@code X-User-Id} header, not by the body.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SearchRouteRequest {

    /** Optional label of the route (defaults to "start → end"). */
    private String name;

    /** Optional human-readable departure / arrival (default to the coordinates). */
    private String startLocation;
    private String endLocation;

    @NotNull(message = "startLat is required")
    private Double startLat;

    @NotNull(message = "startLng is required")
    private Double startLng;

    @NotNull(message = "endLat is required")
    private Double endLat;

    @NotNull(message = "endLng is required")
    private Double endLng;
}
