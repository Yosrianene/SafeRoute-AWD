package com.saferoute.routeservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/** Response of {@code GET /api/routes/safe?from=&to=}. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SafeRouteSuggestionResponse {

    private String from;
    private String to;
    private RouteOptionResponse recommended;
    private List<RouteOptionResponse> options;
}
