package com.saferoute.notificationservice.service;

import com.saferoute.notificationservice.document.Notification;
import com.saferoute.notificationservice.document.NotificationType;
import com.saferoute.notificationservice.dto.*;
import com.saferoute.notificationservice.exception.ForbiddenException;
import com.saferoute.notificationservice.exception.ResourceNotFoundException;
import com.saferoute.notificationservice.mapper.NotificationMapper;
import com.saferoute.notificationservice.messaging.IncidentValidatedEvent;
import com.saferoute.notificationservice.messaging.RiskZoneEvent;
import com.saferoute.notificationservice.repository.NotificationRepository;
import com.saferoute.notificationservice.repository.SubscriptionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final NotificationMapper notificationMapper;

    // ─────────────────────────── CREATE ──────────────────────────────

    public Mono<NotificationResponse> createNotification(NotificationRequest request, String userId) {
        log.debug("Creating notification for userId={} type={}", userId, request.getType());
        Notification entity = notificationMapper.toEntity(request, userId);
        return notificationRepository.save(entity)
                .map(notificationMapper::toResponse)
                .doOnSuccess(r -> log.info("Notification created: id={} userId={}", r.getId(), r.getUserId()));
    }

    // ─────────────────────────── READ ────────────────────────────────

    /** MS7: retourne uniquement les notifications du principal connecté */
    public Flux<NotificationResponse> getMyNotifications(String userId) {
        return notificationRepository.findByUserIdOrderByDateDesc(userId)
                .map(notificationMapper::toResponse);
    }

    public Flux<NotificationResponse> getNotificationsByUserAndStatus(String userId, String status) {
        return notificationRepository.findByUserIdAndStatusOrderByDateDesc(userId, status.toUpperCase())
                .map(notificationMapper::toResponse);
    }

    public Flux<NotificationResponse> getNotificationsByUserAndType(String userId, String type) {
        NotificationType parsedType = NotificationType.valueOf(type.toUpperCase());
        return notificationRepository.findByUserIdAndTypeOrderByDateDesc(userId, parsedType)
                .map(notificationMapper::toResponse);
    }

    public Mono<NotificationResponse> getNotificationById(String id, String userId) {
        return notificationRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Notification introuvable, id=" + id)))
                .flatMap(n -> {
                    if (!n.getUserId().equals(userId)) {
                        return Mono.error(new ForbiddenException("Accès refusé à la notification id=" + id));
                    }
                    return Mono.just(notificationMapper.toResponse(n));
                });
    }

    public Mono<Long> countUnread(String userId) {
        return notificationRepository.countByUserIdAndLuFalse(userId);
    }

    // ─────────────────────────── STATUS UPDATES ──────────────────────

    /**
     * MS7 : PUT /notifications/{id}/read
     * Vérifie que la notification appartient bien au principal avant de la marquer lue.
     */
    public Mono<NotificationResponse> markAsRead(String id, String userId) {
        return notificationRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Notification introuvable, id=" + id)))
                .flatMap(n -> {
                    if (!n.getUserId().equals(userId)) {
                        return Mono.error(new ForbiddenException("Accès refusé à la notification id=" + id));
                    }
                    n.setLu(true);
                    n.setStatus("READ");
                    n.setReadAt(Instant.now());
                    return notificationRepository.save(n);
                })
                .map(notificationMapper::toResponse)
                .doOnSuccess(r -> log.info("Notification id={} marquée lue par userId={}", id, userId));
    }

    public Mono<Long> markAllAsRead(String userId) {
        return notificationRepository.findByUserIdAndStatusOrderByDateDesc(userId, "UNREAD")
                .flatMap(n -> {
                    n.setLu(true);
                    n.setStatus("READ");
                    n.setReadAt(Instant.now());
                    return notificationRepository.save(n);
                })
                .count()
                .doOnSuccess(count -> log.info("Marked {} notifications as read for userId={}", count, userId));
    }

    public Mono<NotificationResponse> archiveNotification(String id, String userId) {
        return notificationRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Notification introuvable, id=" + id)))
                .flatMap(n -> {
                    if (!n.getUserId().equals(userId)) {
                        return Mono.error(new ForbiddenException("Accès refusé à la notification id=" + id));
                    }
                    n.setStatus("ARCHIVED");
                    return notificationRepository.save(n);
                })
                .map(notificationMapper::toResponse);
    }

    // ─────────────────────────── DELETE ──────────────────────────────

    public Mono<Void> deleteNotification(String id, String userId) {
        return notificationRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException("Notification introuvable, id=" + id)))
                .flatMap(n -> {
                    if (!n.getUserId().equals(userId)) {
                        return Mono.error(new ForbiddenException("Accès refusé à la notification id=" + id));
                    }
                    return notificationRepository.delete(n);
                });
    }

    public Mono<Void> deleteAllByUser(String userId) {
        return notificationRepository.deleteByUserId(userId)
                .doOnSuccess(v -> log.info("All notifications deleted for userId={}", userId));
    }

    // ─────────────────────────── STATS ───────────────────────────────

    public Mono<NotificationStatsResponse> getStats(String userId) {
        Flux<Notification> allNotifs = notificationRepository.findByUserIdOrderByDateDesc(userId).cache();

        Mono<Long> total     = allNotifs.count();
        Mono<Long> unread    = allNotifs.filter(n -> !n.isLu() && "UNREAD".equals(n.getStatus())).count();
        Mono<Long> read      = allNotifs.filter(n -> n.isLu() || "READ".equals(n.getStatus())).count();
        Mono<Long> archived  = allNotifs.filter(n -> "ARCHIVED".equals(n.getStatus())).count();
        Mono<Long> deviation = allNotifs.filter(n -> NotificationType.ROUTE_DEVIATION.equals(n.getType())).count();
        Mono<Long> incident  = allNotifs.filter(n -> NotificationType.INCIDENT_NEARBY.equals(n.getType())).count();
        Mono<Long> alert     = allNotifs.filter(n -> NotificationType.ALERT_CREATED.equals(n.getType())).count();
        Mono<Long> completed = allNotifs.filter(n -> NotificationType.ROUTE_COMPLETED.equals(n.getType())).count();
        Mono<Long> system    = allNotifs.filter(n -> NotificationType.SYSTEM.equals(n.getType())).count();

        return Mono.zip(
                List.of(total, unread, read, archived, deviation, incident, alert, completed, system),
                arr -> NotificationStatsResponse.builder()
                        .userId(userId)
                        .totalNotifications((Long) arr[0])
                        .unreadCount((Long) arr[1])
                        .readCount((Long) arr[2])
                        .archivedCount((Long) arr[3])
                        .routeDeviationCount((Long) arr[4])
                        .incidentNearbyCount((Long) arr[5])
                        .alertCreatedCount((Long) arr[6])
                        .routeCompletedCount((Long) arr[7])
                        .systemCount((Long) arr[8])
                        .build()
        );
    }

    // ─────────────────────────── RABBITMQ PROCESSING ─────────────────

    /**
     * Traitement idempotent d'un événement IncidentValidated.
     * Pour chaque abonné à la zone concernée, crée une notification
     * (vérification d'idempotence sur eventId + userId).
     */
    public Mono<Void> processIncidentValidated(IncidentValidatedEvent event) {
        String zone = event.getZone();
        String eventId = event.getEventId();

        return subscriptionRepository.findByZoneIgnoreCase(zone)
                .flatMap(sub -> {
                    String userId = sub.getUserId();
                    return notificationRepository.existsByEventIdAndUserId(eventId, userId)
                            .flatMap(exists -> {
                                if (Boolean.TRUE.equals(exists)) {
                                    log.debug("Doublon ignoré: eventId={} userId={}", eventId, userId);
                                    return Mono.empty();
                                }
                                Notification notif = Notification.builder()
                                        .userId(userId)
                                        .type(NotificationType.INCIDENT_NEARBY)
                                        .title("Incident à proximité : " + event.getTitle())
                                        .message(event.getDescription() != null ? event.getDescription() : "Un incident a été signalé dans votre zone abonnée.")
                                        .lu(false)
                                        .status("UNREAD")
                                        .priority(mapSeverityToPriority(event.getSeverity()))
                                        .referenceId(event.getIncidentId())
                                        .referenceType("Incident")
                                        .eventId(eventId)
                                        .sentViaEmail(false)
                                        .date(Instant.now())
                                        .build();
                                return notificationRepository.save(notif)
                                        .doOnSuccess(n -> log.info("Notification créée pour userId={} zone={} eventId={}", userId, zone, eventId));
                            });
                })
                .then();
    }

    /**
     * Zone à risque modifiée (MS5) : prévient les abonnés de cette zone quand son niveau change.
     * Un abonnement à une zone de MS5 contient son identifiant (ex. "zone-8179-2253").
     */
    public Mono<Void> processRiskZone(RiskZoneEvent event) {
        if (Objects.equals(event.getLevel(), event.getPreviousLevel())) {
            return Mono.empty(); // seul le score a bougé : pas de notification
        }
        return subscriptionRepository.findByZoneIgnoreCase(event.getZoneId())
                .flatMap(sub -> notificationRepository.existsByEventIdAndUserId(event.getEventId(), sub.getUserId())
                        .filter(exists -> !exists)
                        .flatMap(nouveau -> notificationRepository.save(riskZoneNotification(event, sub.getUserId()))))
                .doOnNext(n -> log.info("Notification zone à risque créée pour userId={} zoneId={}",
                        n.getUserId(), event.getZoneId()))
                .then();
    }

    private static Notification riskZoneNotification(RiskZoneEvent event, String userId) {
        boolean supprimee = event.getLevel() == null;
        return Notification.builder()
                .userId(userId)
                .type(NotificationType.RISK_ZONE)
                .title(supprimee ? "Zone suivie : plus de risque connu"
                        : "Zone suivie : risque " + niveau(event.getLevel()))
                .message(supprimee ? "Cette zone n'a plus aucun incident validé."
                        : (event.getPreviousLevel() == null ? "Nouvelle zone à risque"
                                : "Le risque était " + niveau(event.getPreviousLevel()))
                                + " : score " + event.getRiskScore() + "/100, "
                                + event.getIncidentCount() + " incident(s) validé(s).")
                .priority(supprimee ? "LOW" : switch (event.getLevel()) {
                    case "ELEVE" -> "HIGH";
                    case "MOYEN" -> "NORMAL";
                    default -> "LOW";
                })
                .referenceType("RiskZone")
                .metadata(event.getZoneId())
                .eventId(event.getEventId())
                .build();
    }

    private static String niveau(String level) {
        return "ELEVE".equals(level) ? "élevé" : level.toLowerCase();
    }

    private String mapSeverityToPriority(String severity) {
        if (severity == null) return "NORMAL";
        return switch (severity.toUpperCase()) {
            case "CRITICAL" -> "CRITICAL";
            case "HIGH"     -> "HIGH";
            case "LOW"      -> "LOW";
            default         -> "NORMAL";
        };
    }
}
