package com.saferoute.routeservice.controller;

import com.saferoute.routeservice.dto.SafeRouteSuggestionResponse;
import com.saferoute.routeservice.dto.SearchRouteRequest;
import com.saferoute.routeservice.dto.SearchRouteResponse;
import com.saferoute.routeservice.service.RouteSearchService;
import com.saferoute.routeservice.util.CurrentUser;
import com.saferoute.routeservice.util.GeoUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import javax.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

/**
 * Endpoints of the MS3 specification:
 * {@code POST /api/routes/search} and {@code GET /api/routes/safe?from=&to=}.
 */
@RestController
@RequestMapping("/api/routes")
@RequiredArgsConstructor
@Tag(name = "Route Search", description = "Search routes and get the safest option")
public class RouteSearchController {

    private final RouteSearchService routeSearchService;

    @PostMapping("/search")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Search routes (departure → arrival), score them and save the recommended one")
    public Mono<SearchRouteResponse> search(
            @RequestHeader(value = CurrentUser.HEADER, required = false) String userHeader,
            @RequestParam(value = "userId", required = false) Long userIdParam,
            @Valid @RequestBody SearchRouteRequest request) {
        return routeSearchService.search(CurrentUser.resolve(userHeader, userIdParam), request);
    }

    @GetMapping("/safe")
    @Operation(summary = "Get the safest route between two points (from and to as 'lat,lng')")
    public Mono<SafeRouteSuggestionResponse> safe(@RequestParam String from, @RequestParam String to) {
        double[] start = GeoUtils.parseLatLng(from, "from");
        double[] end = GeoUtils.parseLatLng(to, "to");
        return routeSearchService.suggest(start[0], start[1], end[0], end[1]);
    }
}
