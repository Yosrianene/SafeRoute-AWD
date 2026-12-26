package com.saferoute.notificationservice.service;

import com.saferoute.notificationservice.dto.NotificationPreferenceRequest;
import com.saferoute.notificationservice.dto.NotificationPreferenceResponse;
import com.saferoute.notificationservice.document.NotificationPreference;
import com.saferoute.notificationservice.exception.ResourceNotFoundException;
import com.saferoute.notificationservice.repository.NotificationPreferenceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationPreferenceService {

    private final NotificationPreferenceRepository preferenceRepository;

    // ─────────────────────────── MAPPER ──────────────────────────────

    private NotificationPreferenceResponse toResponse(NotificationPreference p) {
        return NotificationPreferenceResponse.builder()
                .id(p.getId())
                .userId(p.getUserId())
                .emailEnabled(p.getEmailEnabled())
                .pushEnabled(p.getPushEnabled())
                .inAppEnabled(p.getInAppEnabled())
                .routeDeviationEnabled(p.getRouteDeviationEnabled())
                .incidentNearbyEnabled(p.getIncidentNearbyEnabled())
                .alertCreatedEnabled(p.getAlertCreatedEnabled())
                .routeCompletedEnabled(p.getRouteCompletedEnabled())
                .systemEnabled(p.getSystemEnabled())
                .quietHoursStart(p.getQuietHoursStart())
                .quietHoursEnd(p.getQuietHoursEnd())
                .quietHoursEnabled(p.getQuietHoursEnabled())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }

    // ─────────────────────────── GET or CREATE DEFAULT ───────────────

    public Mono<NotificationPreferenceResponse> getOrCreatePreferences(Long userId) {
        return preferenceRepository.findByUserId(userId)
                .switchIfEmpty(createDefaultPreferences(userId))
                .map(this::toResponse);
    }

    private Mono<NotificationPreference> createDefaultPreferences(Long userId) {
        log.info("Creating default notification preferences for userId={}", userId);
        NotificationPreference pref = NotificationPreference.builder()
                .userId(userId)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
        return preferenceRepository.save(pref);
    }

    // ─────────────────────────── UPDATE ──────────────────────────────

    public Mono<NotificationPreferenceResponse> updatePreferences(Long userId,
                                                                   NotificationPreferenceRequest request) {
        return preferenceRepository.findByUserId(userId)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "Préférences introuvables pour userId=" + userId)))
                .map(pref -> {
                    if (request.getEmailEnabled() != null)           pref.setEmailEnabled(request.getEmailEnabled());
                    if (request.getPushEnabled() != null)            pref.setPushEnabled(request.getPushEnabled());
                    if (request.getInAppEnabled() != null)           pref.setInAppEnabled(request.getInAppEnabled());
                    if (request.getRouteDeviationEnabled() != null)  pref.setRouteDeviationEnabled(request.getRouteDeviationEnabled());
                    if (request.getIncidentNearbyEnabled() != null)  pref.setIncidentNearbyEnabled(request.getIncidentNearbyEnabled());
                    if (request.getAlertCreatedEnabled() != null)    pref.setAlertCreatedEnabled(request.getAlertCreatedEnabled());
                    if (request.getRouteCompletedEnabled() != null)  pref.setRouteCompletedEnabled(request.getRouteCompletedEnabled());
                    if (request.getSystemEnabled() != null)          pref.setSystemEnabled(request.getSystemEnabled());
                    if (request.getQuietHoursStart() != null)        pref.setQuietHoursStart(request.getQuietHoursStart());
                    if (request.getQuietHoursEnd() != null)          pref.setQuietHoursEnd(request.getQuietHoursEnd());
                    if (request.getQuietHoursEnabled() != null)      pref.setQuietHoursEnabled(request.getQuietHoursEnabled());
                    pref.setUpdatedAt(LocalDateTime.now());
                    return pref;
                })
                .flatMap(preferenceRepository::save)
                .map(this::toResponse);
    }

    // ─────────────────────────── RESET ───────────────────────────────

    public Mono<NotificationPreferenceResponse> resetPreferences(Long userId) {
        return preferenceRepository.findByUserId(userId)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "Préférences introuvables pour userId=" + userId)))
                .map(pref -> {
                    pref.setEmailEnabled(true);
                    pref.setPushEnabled(true);
                    pref.setInAppEnabled(true);
                    pref.setRouteDeviationEnabled(true);
                    pref.setIncidentNearbyEnabled(true);
                    pref.setAlertCreatedEnabled(true);
                    pref.setRouteCompletedEnabled(false);
                    pref.setSystemEnabled(true);
                    pref.setQuietHoursStart("22:00");
                    pref.setQuietHoursEnd("07:00");
                    pref.setQuietHoursEnabled(false);
                    pref.setUpdatedAt(LocalDateTime.now());
                    return pref;
                })
                .flatMap(preferenceRepository::save)
                .map(this::toResponse);
    }
}
