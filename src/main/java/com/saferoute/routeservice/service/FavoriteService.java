package com.saferoute.routeservice.service;

import com.saferoute.routeservice.dto.FavoriteRequest;
import com.saferoute.routeservice.dto.FavoriteResponse;
import com.saferoute.routeservice.entity.Favorite;
import com.saferoute.routeservice.exception.ResourceNotFoundException;
import com.saferoute.routeservice.repository.FavoriteRepository;
import com.saferoute.routeservice.repository.ItineraryRepository;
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
    private final ItineraryRepository itineraryRepository;

    // ── Add favorite ──────────────────────────────────────────────────────────
    public Mono<FavoriteResponse> addFavorite(FavoriteRequest request) {
        // Verify itinerary exists first
        return itineraryRepository.findById(request.getItineraryId())
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Itinerary", request.getItineraryId())))
                .flatMap(itinerary ->
                        // Check for duplicate
                        favoriteRepository.findByUserIdAndItineraryId(request.getUserId(), request.getItineraryId())
                                .flatMap(existing -> Mono.<FavoriteResponse>error(
                                        new IllegalStateException("Itinerary " + request.getItineraryId()
                                                + " is already in favorites for user " + request.getUserId())))
                                .switchIfEmpty(
                                        favoriteRepository.save(Favorite.builder()
                                                .userId(request.getUserId())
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
    public Flux<FavoriteResponse> findByUserId(Long userId) {
        return favoriteRepository.findByUserId(userId).map(this::toResponse);
    }

    // ── Search favorites by name for a user ───────────────────────────────────
    public Flux<FavoriteResponse> searchByUserId(Long userId, String query) {
        String q = query == null ? "" : query.trim().toLowerCase();
        return favoriteRepository.findByUserId(userId)
                .filter(f -> q.isEmpty() || (f.getName() != null && f.getName().toLowerCase().contains(q)))
                .map(this::toResponse);
    }

    // ── Rename favorite ───────────────────────────────────────────────────────
    public Mono<FavoriteResponse> renameFavorite(Long id, String newName) {
        if (newName == null || newName.trim().isEmpty()) {
            return Mono.error(new IllegalArgumentException("Favorite name must not be empty"));
        }
        return favoriteRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Favorite", id)))
                .flatMap(existing -> {
                    existing.setName(newName.trim());
                    return favoriteRepository.save(existing);
                })
                .map(this::toResponse)
                .doOnSuccess(r -> log.info("Renamed favorite id={} to '{}'", r.getId(), r.getName()));
    }

    // ── Get by ID ─────────────────────────────────────────────────────────────
    public Mono<FavoriteResponse> findById(Long id) {
        return favoriteRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Favorite", id)))
                .map(this::toResponse);
    }

    // ── Remove favorite by ID ─────────────────────────────────────────────────
    public Mono<Void> removeFavorite(Long id) {
        return favoriteRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Favorite", id)))
                .flatMap(favoriteRepository::delete)
                .doOnSuccess(v -> log.info("Removed favorite id={}", id));
    }

    // ── Remove favorite by userId + itineraryId ───────────────────────────────
    public Mono<Void> removeFavoriteByUserAndItinerary(Long userId, Long itineraryId) {
        return favoriteRepository.findByUserIdAndItineraryId(userId, itineraryId)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "Favorite for userId=" + userId + " itineraryId=" + itineraryId + " not found")))
                .flatMap(favoriteRepository::delete)
                .doOnSuccess(v -> log.info("Removed favorite userId={} itineraryId={}", userId, itineraryId));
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
