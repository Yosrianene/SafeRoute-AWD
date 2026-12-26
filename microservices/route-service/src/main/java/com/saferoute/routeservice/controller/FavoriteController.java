package com.saferoute.routeservice.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import com.saferoute.routeservice.util.CurrentUser;
import com.saferoute.routeservice.dto.FavoriteRequest;
import com.saferoute.routeservice.dto.FavoriteResponse;
import com.saferoute.routeservice.service.FavoriteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import javax.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

/**
 * REST controller for user Favorites management.
 * Base path: {@code /api/routes/favorites}
 */
@RestController
@RequestMapping("/api/routes/favorites")
@RequiredArgsConstructor
@Tag(name = "Favorites", description = "Manage user favorite itineraries")
public class FavoriteController {

    private final FavoriteService favoriteService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add an itinerary to favorites")
    public Mono<FavoriteResponse> addFavorite(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody FavoriteRequest request) {
        return favoriteService.addFavorite(request, CurrentUser.from(jwt));
    }

    @GetMapping("/user/{userId}")
    @Operation(summary = "Get all favorites for a user")
    public Flux<FavoriteResponse> findByUserId(@AuthenticationPrincipal Jwt jwt, @PathVariable String userId) {
        CurrentUser.from(jwt).checkAccess(userId);
        return favoriteService.findByUserId(userId);
    }

    @GetMapping("/user/{userId}/search")
    @Operation(summary = "Search favorites by name for a user")
    public Flux<FavoriteResponse> searchByUserId(@AuthenticationPrincipal Jwt jwt, @PathVariable String userId,
                                                 @RequestParam(defaultValue = "") String q) {
        CurrentUser.from(jwt).checkAccess(userId);
        return favoriteService.searchByUserId(userId, q);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Rename a favorite itinerary")
    public Mono<FavoriteResponse> rename(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                         @RequestBody java.util.Map<String, String> body) {
        return favoriteService.renameFavorite(id, body.get("name"), CurrentUser.from(jwt));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a favorite by ID")
    public Mono<FavoriteResponse> findById(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return favoriteService.findById(id, CurrentUser.from(jwt));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Remove a favorite by ID")
    public Mono<Void> removeFavorite(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return favoriteService.removeFavorite(id, CurrentUser.from(jwt));
    }

    @DeleteMapping("/user/{userId}/itinerary/{itineraryId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Remove a favorite by user ID and itinerary ID")
    public Mono<Void> removeFavoriteByUserAndItinerary(@AuthenticationPrincipal Jwt jwt, @PathVariable String userId,
                                                        @PathVariable Long itineraryId) {
        CurrentUser.from(jwt).checkAccess(userId);
        return favoriteService.removeFavoriteByUserAndItinerary(userId, itineraryId);
    }
}
