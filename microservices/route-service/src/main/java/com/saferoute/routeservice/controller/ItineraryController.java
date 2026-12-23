package com.saferoute.routeservice.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import com.saferoute.routeservice.util.CurrentUser;
import com.saferoute.routeservice.dto.DeviationCheckRequest;
import com.saferoute.routeservice.dto.DeviationCheckResponse;
import com.saferoute.routeservice.dto.EcoImpactResponse;
import com.saferoute.routeservice.dto.ItineraryRequest;
import com.saferoute.routeservice.dto.ItineraryResponse;
import com.saferoute.routeservice.service.ItineraryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import javax.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Map;

/**
 * REST controller for Itinerary (route) management.
 * Base path: {@code /api/routes/itineraries}
 */
@RestController
@RequestMapping("/api/routes/itineraries")
@RequiredArgsConstructor
@Tag(name = "Itineraries", description = "Create and manage route itineraries")
public class ItineraryController {

    private final ItineraryService itineraryService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a new itinerary")
    public Mono<ItineraryResponse> create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ItineraryRequest request) {
        return itineraryService.create(request, jwt.getSubject());
    }

    @GetMapping
    @Operation(summary = "List all itineraries (ADMIN)")
    public Flux<ItineraryResponse> findAll(@AuthenticationPrincipal Jwt jwt) {
        CurrentUser.from(jwt).requireAdmin();
        return itineraryService.findAll();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get itinerary by ID")
    public Mono<ItineraryResponse> findById(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return itineraryService.findById(id, CurrentUser.from(jwt));
    }

    @GetMapping("/user/{userId}")
    @Operation(summary = "Get all itineraries for a user")
    public Flux<ItineraryResponse> findByUserId(@AuthenticationPrincipal Jwt jwt, @PathVariable String userId) {
        CurrentUser.from(jwt).checkAccess(userId);
        return itineraryService.findByUserId(userId);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an itinerary")
    public Mono<ItineraryResponse> update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                          @Valid @RequestBody ItineraryRequest request) {
        return itineraryService.update(id, request, CurrentUser.from(jwt));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete an itinerary")
    public Mono<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return itineraryService.delete(id, CurrentUser.from(jwt));
    }

    @GetMapping("/{id}/eco-impact")
    @Operation(summary = "Calculate eco-mobility impact, fuel cost (TND), CO2 and calories for an itinerary")
    public Mono<EcoImpactResponse> ecoImpact(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                             @RequestParam(defaultValue = "DRIVING") String mode) {
        return itineraryService.calculateEcoImpact(id, mode, CurrentUser.from(jwt));
    }

    @GetMapping("/{id}/export")
    @Operation(summary = "Export an itinerary as standard GeoJSON FeatureCollection")
    public Mono<Map<String, Object>> exportGeoJson(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return itineraryService.exportGeoJson(id, CurrentUser.from(jwt));
    }

    @PostMapping("/{id}/check-deviation")
    @Operation(summary = "Check whether a GPS coordinate has deviated from an itinerary")
    public Mono<DeviationCheckResponse> checkDeviation(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                                       @Valid @RequestBody DeviationCheckRequest request) {
        return itineraryService.checkDeviation(id, request, CurrentUser.from(jwt));
    }
}
