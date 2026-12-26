package com.saferoute.notificationservice.controller;

import com.saferoute.notificationservice.dto.NotificationPreferenceRequest;
import com.saferoute.notificationservice.dto.NotificationPreferenceResponse;
import com.saferoute.notificationservice.service.NotificationPreferenceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/preferences")
@RequiredArgsConstructor
@Tag(name = "Préférences de notification",
     description = "Gestion des préférences de notification par utilisateur (canaux, types, heures silencieuses)")
public class NotificationPreferenceController {

    private final NotificationPreferenceService preferenceService;

    // ─────────────────────────── GET or CREATE DEFAULT ───────────────

    @GetMapping("/user/{userId}")
    @Operation(summary = "Récupérer les préférences d'un utilisateur (ou créer les valeurs par défaut)")
    public Mono<NotificationPreferenceResponse> getOrCreate(@PathVariable Long userId) {
        return preferenceService.getOrCreatePreferences(userId);
    }

    // ─────────────────────────── UPDATE ──────────────────────────────

    @PutMapping("/user/{userId}")
    @Operation(summary = "Mettre à jour les préférences de notification — Met à jour uniquement les champs fournis")
    public Mono<NotificationPreferenceResponse> update(
            @PathVariable Long userId,
            @RequestBody NotificationPreferenceRequest request) {
        return preferenceService.updatePreferences(userId, request);
    }

    // ─────────────────────────── RESET ───────────────────────────────

    @PostMapping("/user/{userId}/reset")
    @Operation(summary = "Réinitialiser les préférences aux valeurs par défaut")
    public Mono<NotificationPreferenceResponse> reset(@PathVariable Long userId) {
        return preferenceService.resetPreferences(userId);
    }
}
