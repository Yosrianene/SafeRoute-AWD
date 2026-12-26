package com.saferoute.sos.service;

import com.saferoute.sos.client.dto.UserEmergencyContactDto;
import com.saferoute.sos.dto.AdminUserOverviewDto;
import com.saferoute.sos.dto.CreateSosRequest;
import com.saferoute.sos.dto.PatchSosRequest;
import com.saferoute.sos.dto.UpdateLocationRequest;
import com.saferoute.sos.entity.EmergencyContact;
import com.saferoute.sos.entity.SosAlert;
import com.saferoute.sos.entity.SosStatus;
import com.saferoute.sos.exception.BlockedUserException;
import com.saferoute.sos.exception.BusinessConflictException;
import com.saferoute.sos.exception.ResourceNotFoundException;
import com.saferoute.sos.messaging.SosEventPublisher;
import com.saferoute.sos.messaging.UserEventConsumer;
import com.saferoute.sos.repository.EmergencyContactRepository;
import com.saferoute.sos.repository.SosAlertRepository;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

@Service
@Transactional
public class SosService {

    private static final Logger log = LoggerFactory.getLogger(SosService.class);

    private final SosAlertRepository sosAlertRepository;
    private final EmergencyContactRepository emergencyContactRepository;
    private final UserIntegrationService userIntegrationService;
    private final SosEventPublisher sosEventPublisher;
    private final ObjectProvider<UserEventConsumer> userEventConsumerProvider;
    private final Counter triggeredAlertsCounter;
    private final Counter resolvedAlertsCounter;
    private final Counter cancelledAlertsCounter;

    public SosService(
            SosAlertRepository sosAlertRepository,
            EmergencyContactRepository emergencyContactRepository,
            UserIntegrationService userIntegrationService,
            SosEventPublisher sosEventPublisher,
            ObjectProvider<UserEventConsumer> userEventConsumerProvider,
            MeterRegistry meterRegistry) {
        this.sosAlertRepository = sosAlertRepository;
        this.emergencyContactRepository = emergencyContactRepository;
        this.userIntegrationService = userIntegrationService;
        this.sosEventPublisher = sosEventPublisher;
        this.userEventConsumerProvider = userEventConsumerProvider;
        this.triggeredAlertsCounter = Counter.builder("sos.alerts.triggered.total")
                .description("Nombre total d'alertes SOS déclenchées")
                .register(meterRegistry);
        this.resolvedAlertsCounter = Counter.builder("sos.alerts.resolved.total")
                .description("Nombre total d'alertes SOS résolues")
                .register(meterRegistry);
        this.cancelledAlertsCounter = Counter.builder("sos.alerts.cancelled.total")
                .description("Nombre total d'alertes SOS annulées")
                .register(meterRegistry);
    }

    /**
     * POST /sos (ou /api/sos) : Déclencher une alerte SOS
     */
    public SosAlert triggerAlert(CreateSosRequest request, Long authenticatedUserId) {
        String keycloakId = extractCurrentKeycloakId();
        ensureUserNotBlocked(keycloakId);

        Long targetUserId = (authenticatedUserId != null) ? authenticatedUserId :
                (request.getUserId() != null ? request.getUserId() : 1L);

        SosAlert alert = new SosAlert();
        alert.setUserId(targetUserId);
        alert.setKeycloakId(keycloakId);
        alert.setLatitude(request.getLatitude());
        alert.setLongitude(request.getLongitude());
        alert.setMessage(request.getMessage() != null && !request.getMessage().isBlank()
                ? request.getMessage().trim()
                : "Alerte SOS d'urgence déclenchée !");
        alert.setStatut(SosStatus.ACTIVE);
        alert.setDate(LocalDateTime.now());

        SosAlert saved = sosAlertRepository.save(alert);
        triggeredAlertsCounter.increment();

        log.info("[SOS SERVICE] Alerte #{} déclenchée pour userId={} keycloakId={} (lat={}, lng={}).",
                saved.getId(), targetUserId, keycloakId, saved.getLatitude(), saved.getLongitude());

        // S6 (Communication synchrone) : récupération des contacts d'urgence via MS1 (OpenFeign + JWT) avec repli local
        UserIntegrationService.ResolvedContacts resolved = userIntegrationService.resolveWithSource(keycloakId, targetUserId);
        saved.setNotifiedContacts(resolved.contacts());
        saved.setContactsSource(resolved.source());

        // S7 (Communication asynchrone) : publication de l'événement métier sur RabbitMQ (saferoute.exchange)
        sosEventPublisher.publishAlertTriggered(saved, resolved.contacts());

        return saved;
    }

    /**
     * GET /sos/me (ou /api/sos/me) : Liste des alertes de l'utilisateur
     */
    @Transactional(readOnly = true)
    public List<SosAlert> getUserAlerts(Long userId) {
        String keycloakId = extractCurrentKeycloakId();
        if (keycloakId != null && userId == null) {
            return sosAlertRepository.findByKeycloakIdOrderByDateDesc(keycloakId);
        }
        Long targetUserId = (userId != null) ? userId : 1L;
        return sosAlertRepository.findByUserIdOrderByDateDesc(targetUserId);
    }

    private String extractCurrentKeycloakId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken jwtAuth) {
            return jwtAuth.getToken().getSubject();
        }
        return null;
    }

    private void ensureUserNotBlocked(String keycloakId) {
        if (keycloakId == null) {
            return;
        }
        UserEventConsumer consumer = userEventConsumerProvider.getIfAvailable();
        if (consumer != null && consumer.isUserBlocked(keycloakId)) {
            throw new BlockedUserException(
                    "Votre compte a été bloqué par un administrateur (événement MS1 user.blocked).");
        }
    }

    /**
     * GET /sos/{id} : Récupérer une alerte par son identifiant
     */
    @Transactional(readOnly = true)
    public SosAlert getAlertById(Long id) {
        return findAlertOrThrow(id);
    }

    /**
     * PUT /sos/{id}/location : Mettre à jour la géolocalisation en temps réel
     */
    public SosAlert updateLocation(Long id, UpdateLocationRequest request) {
        SosAlert alert = findAlertOrThrow(id);
        ensureAlertIsOpen(alert, "mettre à jour la position");

        alert.setLatitude(request.getLatitude());
        alert.setLongitude(request.getLongitude());
        SosAlert saved = sosAlertRepository.save(alert);

        log.info("[SOS SERVICE] Position mise à jour pour l'alerte #{}: lat={}, lng={}",
                id, request.getLatitude(), request.getLongitude());

        sosEventPublisher.publishLocationUpdated(saved);
        return saved;
    }

    /**
     * PATCH /sos/{id} : Modification partielle d'une alerte SOS (position, message, statut)
     */
    public SosAlert patchAlert(Long id, PatchSosRequest request) {
        SosAlert alert = findAlertOrThrow(id);
        ensureAlertIsOpen(alert, "modifier");

        boolean locationChanged = false;
        boolean statusChanged = false;

        if (request.getLatitude() != null) {
            alert.setLatitude(request.getLatitude());
            locationChanged = true;
        }
        if (request.getLongitude() != null) {
            alert.setLongitude(request.getLongitude());
            locationChanged = true;
        }
        if (request.getMessage() != null && !request.getMessage().isBlank()) {
            alert.setMessage(request.getMessage().trim());
        }
        if (request.getStatut() != null && request.getStatut() != alert.getStatut()) {
            alert.setStatut(request.getStatut());
            statusChanged = true;
        }

        SosAlert saved = sosAlertRepository.save(alert);

        if (locationChanged) {
            sosEventPublisher.publishLocationUpdated(saved);
        }
        if (statusChanged) {
            if (saved.getStatut() == SosStatus.RESOLUE) {
                resolvedAlertsCounter.increment();
            } else if (saved.getStatut() == SosStatus.ANNULEE) {
                cancelledAlertsCounter.increment();
            }
            sosEventPublisher.publishStatusChanged(saved);
        }

        return saved;
    }

    /**
     * PUT /sos/{id}/cancel : Annuler l'alerte
     */
    public SosAlert cancelAlert(Long id) {
        SosAlert alert = findAlertOrThrow(id);
        ensureAlertIsOpen(alert, "annuler");

        alert.setStatut(SosStatus.ANNULEE);
        SosAlert saved = sosAlertRepository.save(alert);
        cancelledAlertsCounter.increment();

        log.info("[SOS SERVICE] Alerte #{} annulée par l'utilisateur.", id);
        sosEventPublisher.publishStatusChanged(saved);
        return saved;
    }

    /**
     * PUT /sos/{id}/resolve : Résoudre l'alerte (ADMIN / Secours)
     */
    public SosAlert resolveAlert(Long id) {
        SosAlert alert = findAlertOrThrow(id);
        ensureAlertIsOpen(alert, "résoudre");

        alert.setStatut(SosStatus.RESOLUE);
        SosAlert saved = sosAlertRepository.save(alert);
        resolvedAlertsCounter.increment();

        log.info("[SOS SERVICE] Alerte #{} résolue par l'administrateur / secours.", id);
        sosEventPublisher.publishStatusChanged(saved);
        return saved;
    }

    /**
     * GET /sos/active : Liste des alertes actives ou en cours (ADMIN)
     */
    @Transactional(readOnly = true)
    public List<SosAlert> getActiveAlerts() {
        return sosAlertRepository.findByStatutInOrderByDateDesc(
                List.of(SosStatus.ACTIVE, SosStatus.EN_COURS)
        );
    }

    /**
     * GET /sos/admin/all : Historique global de toutes les alertes (ADMIN)
     */
    @Transactional(readOnly = true)
    public List<SosAlert> getAllAlertsForAdmin() {
        return sosAlertRepository.findAllByOrderByDateDesc();
    }

    /**
     * GET /sos/admin/users-overview : Vue agrégée par utilisateur (historique complet + nombre et liste des contacts)
     */
    @Transactional(readOnly = true)
    public List<AdminUserOverviewDto> getAdminUsersOverview() {
        List<SosAlert> allAlerts = sosAlertRepository.findAllByOrderByDateDesc();
        List<EmergencyContact> allContacts = emergencyContactRepository.findAll();

        Map<Long, List<SosAlert>> alertsByUser = allAlerts.stream()
                .collect(Collectors.groupingBy(SosAlert::getUserId));

        Map<Long, List<EmergencyContact>> contactsByUser = allContacts.stream()
                .collect(Collectors.groupingBy(EmergencyContact::getUserId));

        Set<Long> allUserIds = new TreeSet<>();
        allUserIds.addAll(alertsByUser.keySet());
        allUserIds.addAll(contactsByUser.keySet());

        List<AdminUserOverviewDto> result = new ArrayList<>();
        for (Long userId : allUserIds) {
            List<SosAlert> userAlerts = alertsByUser.getOrDefault(userId, Collections.emptyList());
            List<EmergencyContact> userContacts = contactsByUser.getOrDefault(userId, Collections.emptyList());

            long activeCount = userAlerts.stream()
                    .filter(a -> a.getStatut() == SosStatus.ACTIVE || a.getStatut() == SosStatus.EN_COURS)
                    .count();
            long resolvedCount = userAlerts.stream()
                    .filter(a -> a.getStatut() == SosStatus.RESOLUE)
                    .count();
            long cancelledCount = userAlerts.stream()
                    .filter(a -> a.getStatut() == SosStatus.ANNULEE)
                    .count();
            LocalDateTime lastDate = userAlerts.isEmpty() ? null : userAlerts.get(0).getDate();

            result.add(new AdminUserOverviewDto(
                    userId,
                    userAlerts.size(),
                    activeCount,
                    resolvedCount,
                    cancelledCount,
                    userContacts.size(),
                    lastDate,
                    userAlerts
            ));
        }

        return result;
    }

    private SosAlert findAlertOrThrow(Long id) {
        return sosAlertRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Alerte SOS introuvable avec l'identifiant : " + id));
    }

    private void ensureAlertIsOpen(SosAlert alert, String action) {
        if (alert.getStatut() == SosStatus.RESOLUE || alert.getStatut() == SosStatus.ANNULEE) {
            throw new BusinessConflictException(String.format(
                    "Impossible de %s l'alerte #%d : elle est déjà clôturée avec le statut %s.",
                    action, alert.getId(), alert.getStatut()));
        }
    }
}
