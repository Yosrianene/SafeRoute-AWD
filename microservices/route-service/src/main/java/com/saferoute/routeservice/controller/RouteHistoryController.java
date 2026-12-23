package com.saferoute.routeservice.controller;

import com.saferoute.routeservice.dto.RouteHistoryRequest;
import com.saferoute.routeservice.dto.RouteHistoryResponse;
import com.saferoute.routeservice.dto.RouteStatsResponse;
import com.saferoute.routeservice.service.RouteHistoryService;
import com.saferoute.routeservice.util.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import javax.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

/**
 * REST controller for Route History.
 * Base path: {@code /api/routes/history}
 */
@RestController
@RequestMapping("/api/routes/history")
@RequiredArgsConstructor
@Tag(name = "Route History", description = "Record and query user route travel history")
public class RouteHistoryController {

    private final RouteHistoryService routeHistoryService;

    @GetMapping
    @Operation(summary = "Get the route history of the current user (X-User-Id header)")
    public Flux<RouteHistoryResponse> findMine(
            @RequestHeader(value = CurrentUser.HEADER, required = false) String userHeader,
            @RequestParam(value = "userId", required = false) Long userIdParam) {
        return routeHistoryService.findByUserId(CurrentUser.resolve(userHeader, userIdParam));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Record a new route history entry")
    public Mono<RouteHistoryResponse> record(@Valid @RequestBody RouteHistoryRequest request) {
        return routeHistoryService.record(request);
    }

    @GetMapping("/user/{userId}")
    @Operation(summary = "Get route history for a user (most recent first)")
    public Flux<RouteHistoryResponse> findByUserId(@PathVariable Long userId) {
        return routeHistoryService.findByUserId(userId);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a history entry by ID")
    public Mono<RouteHistoryResponse> findById(@PathVariable Long id) {
        return routeHistoryService.findById(id);
    }

    @GetMapping("/itinerary/{itineraryId}")
    @Operation(summary = "Get all history entries for an itinerary")
    public Flux<RouteHistoryResponse> findByItineraryId(@PathVariable Long itineraryId) {
        return routeHistoryService.findByItineraryId(itineraryId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a history entry by ID")
    public Mono<Void> delete(@PathVariable Long id) {
        return routeHistoryService.delete(id);
    }

    @DeleteMapping("/user/{userId}/clear")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Clear all route history entries for a user")
    public Mono<Void> clearByUserId(@PathVariable Long userId) {
        return routeHistoryService.clearByUserId(userId);
    }

    @GetMapping("/user/{userId}/stats")
    @Operation(summary = "Get aggregated travel statistics for a user")
    public Mono<RouteStatsResponse> getUserStats(@PathVariable Long userId) {
        return routeHistoryService.getUserStats(userId);
    }

    @GetMapping("/user/{userId}/export-csv")
    @Operation(summary = "Export user route history as CSV")
    public Mono<ResponseEntity<String>> exportCsv(@PathVariable Long userId) {
        return routeHistoryService.exportCsvByUserId(userId)
                .map(csv -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=saferoute-history-" + userId + ".csv")
                        .contentType(MediaType.parseMediaType("text/csv"))
                        .body(csv));
    }
}
