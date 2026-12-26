package com.saferoute.sos.service;

import com.saferoute.sos.client.UserServiceClient;
import com.saferoute.sos.client.dto.UserEmergencyContactDto;
import com.saferoute.sos.repository.EmergencyContactRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Service d'intégration synchrone avec MS1 (User Service - Foued) via OpenFeign.
 * MS1 est la source officielle des contacts d'urgence (GET /api/users/{keycloakId}/contacts).
 * Le référentiel local de MS4 sert uniquement de repli résilient (fallback) afin qu'une
 * indisponibilité de MS1 ne bloque jamais le déclenchement d'une alerte SOS.
 */
@Service
public class UserIntegrationService {

    public static final String SOURCE_MS1 = "MS1_USER_SERVICE";
    public static final String SOURCE_LOCAL_FALLBACK = "LOCAL_FALLBACK";

    private static final Logger log = LoggerFactory.getLogger(UserIntegrationService.class);

    private final UserServiceClient userServiceClient;
    private final EmergencyContactRepository emergencyContactRepository;
    private final boolean feignEnabled;

    public record ResolvedContacts(List<UserEmergencyContactDto> contacts, String source) {
    }

    public UserIntegrationService(
            UserServiceClient userServiceClient,
            EmergencyContactRepository emergencyContactRepository,
            @Value("${saferoute.clients.user-service.enabled:false}") boolean feignEnabled) {
        this.userServiceClient = userServiceClient;
        this.emergencyContactRepository = emergencyContactRepository;
        this.feignEnabled = feignEnabled;
    }

    public List<UserEmergencyContactDto> resolveEmergencyContacts(Long userId) {
        return resolveWithSource(null, userId).contacts();
    }

    public ResolvedContacts resolveWithSource(String keycloakId, Long fallbackUserId) {
        String ms1LookupId = (keycloakId != null && !keycloakId.isBlank())
                ? keycloakId
                : (fallbackUserId != null ? String.valueOf(fallbackUserId) : null);

        if (feignEnabled && ms1LookupId != null) {
            try {
                List<UserEmergencyContactDto> remoteContacts = userServiceClient.getEmergencyContactsByUserId(ms1LookupId);
                if (remoteContacts != null && !remoteContacts.isEmpty()) {
                    log.info("[FEIGN -> MS1] {} contact(s) d'urgence récupéré(s) depuis user-service pour '{}'",
                            remoteContacts.size(), ms1LookupId);
                    return new ResolvedContacts(remoteContacts, SOURCE_MS1);
                }
                log.info("[FEIGN -> MS1] Aucun contact retourné par user-service pour '{}', vérification du repli local.",
                        ms1LookupId);
            } catch (Exception ex) {
                log.warn("[FEIGN FALLBACK] MS1 (user-service) indisponible pour '{}' ({}). "
                        + "Bascule automatique sur le repli local de secours.", ms1LookupId, ex.getMessage());
            }
        }

        Long localId = (fallbackUserId != null) ? fallbackUserId : 1L;
        List<UserEmergencyContactDto> localContacts = emergencyContactRepository.findByUserId(localId)
                .stream()
                .map(c -> new UserEmergencyContactDto(c.getId(), c.getUserId(), c.getNom(), c.getTelephone(), c.getRelation()))
                .toList();

        log.info("[LOCAL FALLBACK] {} contact(s) d'urgence trouvé(s) dans le cache local pour l'utilisateur #{}",
                localContacts.size(), localId);
        return new ResolvedContacts(localContacts, SOURCE_LOCAL_FALLBACK);
    }
}
