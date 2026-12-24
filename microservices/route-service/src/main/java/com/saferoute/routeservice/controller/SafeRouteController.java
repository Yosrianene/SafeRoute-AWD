package com.saferoute.routeservice.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import com.saferoute.routeservice.util.CurrentUser;
import com.saferoute.routeservice.dto.SafeRouteResponse;
import com.saferoute.routeservice.service.SafeRouteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

/**
 * REST controller for Safe Route analysis.
 * Base path: {@code /api/routes/safe}
 */
@RestController
@RequestMapping("/api/routes/safe")
@RequiredArgsConstructor
@Tag(name = "Safe Routes", description = "Analyse and retrieve safety information for routes")
public class SafeRouteController {

    private final SafeRouteService safeRouteService;

    @PostMapping("/analyse/{itineraryId}")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Analyse (or refresh) the safety of an itinerary")
    public Mono<SafeRouteResponse> analyse(@AuthenticationPrincipal Jwt jwt, @PathVariable Long itineraryId) {
        return safeRouteService.analyse(itineraryId, CurrentUser.from(jwt));
    }

    @GetMapping("/itinerary/{itineraryId}")
    @Operation(summary = "Get the existing safety analysis for an itinerary")
    public Mono<SafeRouteResponse> findByItineraryId(@AuthenticationPrincipal Jwt jwt, @PathVariable Long itineraryId) {
        return safeRouteService.findByItineraryId(itineraryId, CurrentUser.from(jwt));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a safe-route record by its own ID")
    public Mono<SafeRouteResponse> findById(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return safeRouteService.findById(id, CurrentUser.from(jwt));
    }

    @GetMapping("/all")
    @Operation(summary = "List all safe-route analyses (ADMIN)")
    public Flux<SafeRouteResponse> findAll(@AuthenticationPrincipal Jwt jwt) {
        CurrentUser.from(jwt).requireAdmin();
        return safeRouteService.findAll();
    }

    @DeleteMapping("/itinerary/{itineraryId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete the safety analysis for an itinerary")
    public Mono<Void> deleteByItineraryId(@AuthenticationPrincipal Jwt jwt, @PathVariable Long itineraryId) {
        return safeRouteService.deleteByItineraryId(itineraryId, CurrentUser.from(jwt));
    }
}
