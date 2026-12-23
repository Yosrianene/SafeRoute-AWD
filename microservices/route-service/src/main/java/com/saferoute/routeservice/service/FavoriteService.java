package com.saferoute.routeservice.service;

import com.saferoute.routeservice.util.CurrentUser;
import com.saferoute.routeservice.dto.FavoriteRequest;
import com.saferoute.routeservice.dto.FavoriteResponse;
import com.saferoute.routeservice.entity.Favorite;
import com.saferoute.routeservice.exception.ResourceNotFoundException;
import com.saferoute.routeservice.repository.FavoriteRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;

/**
 * Business logic for managing user favorites.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final ItineraryService itineraryService;

    // ── Add favorite ──────────────────────────────────────────────────────────
    public Mono<FavoriteResponse> addFavorite(FavoriteRequest request, CurrentUser user) {
        // Verify itinerary exists first
        return itineraryService.findOwned(request.getItineraryId(), user)
                .flatMap(itinerary ->
                        // Check for duplicate
                        favoriteRepository.findByUserIdAndItineraryId(user.id(), request.getItineraryId())
                                .flatMap(existing -> Mono.<FavoriteResponse>error(
                                        new IllegalStateException("Itinerary " + request.getItineraryId()
                                                + " is already in favorites for user " + user.id())))
                                .switchIfEmpty(
                                        favoriteRepository.save(Favorite.builder()
                                                .userId(user.id())
                                                .itineraryId(request.getItineraryId())
                                                .name(request.getName() != null
                                                        ? request.getName()
                                                        : itinerary.getName())
                                                .createdAt(LocalDateTime.now())
                                                .build())
                                                .map(this::toResponse)
                                ))
                .doOnSuccess(r -> log.info("Added favorite id={} for userId={}", r.getId(), r.getUserId()));
    }

    // ── List by user ──────────────────────────────────────────────────────────
    public Flux<FavoriteResponse> findByUserId(String userId) {
        return favoriteRepository.findByUserId(userId).map(this::toResponse);
    }

    // ── Search favorites by name for a user ───────────────────────────────────
    public Flux<FavoriteResponse> searchByUserId(String userId, String query) {
        String q = query == null ? "" : query.trim().toLowerCase();
        return favoriteRepository.findByUserId(userId)
                .filter(f -> q.isEmpty() || (f.getName() != null && f.getName().toLowerCase().contains(q)))
                .map(this::toResponse);
    }

    // ── Rename favorite ───────────────────────────────────────────────────────
    public Mono<FavoriteResponse> renameFavorite(Long id, String newName, CurrentUser user) {
        if (newName == null || newName.trim().isEmpty()) {
            return Mono.error(new IllegalArgumentException("Favorite name must not be empty"));
        }
        return findOwned(id, user)
                .flatMap(existing -> {
                    existing.setName(newName.trim());
                    return favoriteRepository.save(existing);
                })
                .map(this::toResponse)
                .doOnSuccess(r -> log.info("Renamed favorite id={} to '{}'", r.getId(), r.getName()));
    }

    // ── Get by ID ─────────────────────────────────────────────────────────────
    public Mono<FavoriteResponse> findById(Long id, CurrentUser user) {
        return findOwned(id, user)
                .map(this::toResponse);
    }

    // ── Remove favorite by ID ─────────────────────────────────────────────────
    public Mono<Void> removeFavorite(Long id, CurrentUser user) {
        return findOwned(id, user)
                .flatMap(favoriteRepository::delete)
                .doOnSuccess(v -> log.info("Removed favorite id={}", id));
    }

    // ── Remove favorite by userId + itineraryId ───────────────────────────────
    public Mono<Void> removeFavoriteByUserAndItinerary(String userId, Long itineraryId) {
        return favoriteRepository.findByUserIdAndItineraryId(userId, itineraryId)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "Favorite for userId=" + userId + " itineraryId=" + itineraryId + " not found")))
                .flatMap(favoriteRepository::delete)
                .doOnSuccess(v -> log.info("Removed favorite userId={} itineraryId={}", userId, itineraryId));
    }

    private Mono<Favorite> findOwned(Long id, CurrentUser user) {
        return favoriteRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Favorite", id)))
                .doOnNext(f -> user.checkAccess(f.getUserId()));
    }

    // ── Mapping ───────────────────────────────────────────────────────────────
    private FavoriteResponse toResponse(Favorite e) {
        return FavoriteResponse.builder()
                .id(e.getId())
                .userId(e.getUserId())
                .itineraryId(e.getItineraryId())
                .name(e.getName())
                .createdAt(e.getCreatedAt())
                .build();
    }
}
