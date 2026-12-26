package com.saferoute.notificationservice.controller;

import com.saferoute.notificationservice.dto.NotificationRequest;
import com.saferoute.notificationservice.dto.NotificationResponse;
import com.saferoute.notificationservice.dto.NotificationStatsResponse;
import com.saferoute.notificationservice.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

/**
 * MS7 — NotificationController (100% indépendant)
 * Routes principales : GET /notifications, PUT /notifications/{id}/read
 * Le userId vient TOUJOURS du JWT (claim "sub"), jamais d'un paramètre de requête.
 */
@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Notifications", description = "Gestion des notifications SafeRoute (MS7)")
public class NotificationController {

    private final NotificationService notificationService;

    private String getUserId(Jwt jwt) {
        return jwt != null ? jwt.getSubject() : "test-user";
    }

    // ── MS7 primary endpoints ─────────────────────────────────────────

    /**
     * GET /notifications
     * Retourne toutes les notifications de l'utilisateur connecté.
     */
    @GetMapping
    @Operation(summary = "Mes notifications")
    public Flux<NotificationResponse> getMyNotifications(@AuthenticationPrincipal Jwt jwt) {
        return notificationService.getMyNotifications(getUserId(jwt));
    }

    /**
     * PUT /notifications/{id}/read
     * Marque une notification comme lue — vérifie la propriété (403 sinon).
     */
    @PutMapping("/{id}/read")
    @Operation(summary = "Marquer une notification comme lue")
    public Mono<NotificationResponse> markAsRead(
            @PathVariable String id,
            @AuthenticationPrincipal Jwt jwt) {
        return notificationService.markAsRead(id, getUserId(jwt));
    }

    // ── Standalone helpers (sans dépendance aux autres microservices) ─

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Créer une notification pour l'utilisateur connecté")
    public Mono<NotificationResponse> createNotification(
            @Valid @RequestBody NotificationRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return notificationService.createNotification(request, getUserId(jwt));
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "Mes notifications filtrées par statut (UNREAD | READ | ARCHIVED)")
    public Flux<NotificationResponse> getByStatus(
            @PathVariable String status,
            @AuthenticationPrincipal Jwt jwt) {
        return notificationService.getNotificationsByUserAndStatus(getUserId(jwt), status);
    }

    @GetMapping("/type/{type}")
    @Operation(summary = "Mes notifications filtrées par type")
    public Flux<NotificationResponse> getByType(
            @PathVariable String type,
            @AuthenticationPrincipal Jwt jwt) {
        return notificationService.getNotificationsByUserAndType(getUserId(jwt), type);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Récupérer une notification par ID (propriété vérifiée)")
    public Mono<NotificationResponse> getById(
            @PathVariable String id,
            @AuthenticationPrincipal Jwt jwt) {
        return notificationService.getNotificationById(id, getUserId(jwt));
    }

    @GetMapping("/unread-count")
    @Operation(summary = "Nombre de mes notifications non lues")
    public Mono<Long> countUnread(@AuthenticationPrincipal Jwt jwt) {
        return notificationService.countUnread(getUserId(jwt));
    }

    @PatchMapping("/read-all")
    @Operation(summary = "Marquer toutes mes notifications comme lues")
    public Mono<Long> markAllAsRead(@AuthenticationPrincipal Jwt jwt) {
        return notificationService.markAllAsRead(getUserId(jwt));
    }

    @PatchMapping("/{id}/archive")
    @Operation(summary = "Archiver une notification (propriété vérifiée)")
    public Mono<NotificationResponse> archive(
            @PathVariable String id,
            @AuthenticationPrincipal Jwt jwt) {
        return notificationService.archiveNotification(id, getUserId(jwt));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Supprimer une notification (propriété vérifiée)")
    public Mono<Void> delete(
            @PathVariable String id,
            @AuthenticationPrincipal Jwt jwt) {
        return notificationService.deleteNotification(id, getUserId(jwt));
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Supprimer toutes mes notifications")
    public Mono<Void> deleteAll(@AuthenticationPrincipal Jwt jwt) {
        return notificationService.deleteAllByUser(getUserId(jwt));
    }

    @GetMapping("/stats")
    @Operation(summary = "Statistiques de mes notifications")
    public Mono<NotificationStatsResponse> getStats(@AuthenticationPrincipal Jwt jwt) {
        return notificationService.getStats(getUserId(jwt));
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary = "Flux SSE : mes notifications non lues en temps réel")
    public Flux<NotificationResponse> streamNotifications(@AuthenticationPrincipal Jwt jwt) {
        return notificationService.getNotificationsByUserAndStatus(getUserId(jwt), "UNREAD");
    }
}
