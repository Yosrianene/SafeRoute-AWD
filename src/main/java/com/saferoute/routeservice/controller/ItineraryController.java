package com.saferoute.routeservice.controller;

import com.saferoute.routeservice.dto.ItineraryRequest;
import com.saferoute.routeservice.dto.ItineraryResponse;
import com.saferoute.routeservice.service.ItineraryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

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
    public Mono<ItineraryResponse> create(@Valid @RequestBody ItineraryRequest request) {
        return itineraryService.create(request);
    }

    @GetMapping
    @Operation(summary = "List all itineraries")
    public Flux<ItineraryResponse> findAll() {
        return itineraryService.findAll();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get itinerary by ID")
    public Mono<ItineraryResponse> findById(@PathVariable Long id) {
        return itineraryService.findById(id);
    }

    @GetMapping("/user/{userId}")
    @Operation(summary = "Get all itineraries for a user")
    public Flux<ItineraryResponse> findByUserId(@PathVariable Long userId) {
        return itineraryService.findByUserId(userId);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an itinerary")
    public Mono<ItineraryResponse> update(@PathVariable Long id,
                                          @Valid @RequestBody ItineraryRequest request) {
        return itineraryService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete an itinerary")
    public Mono<Void> delete(@PathVariable Long id) {
        return itineraryService.delete(id);
    }
}
