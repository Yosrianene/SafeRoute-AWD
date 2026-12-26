package com.saferoute.feedback.service;

import com.saferoute.feedback.client.IncidentClient;
import com.saferoute.feedback.client.RiskZoneClient;
import com.saferoute.feedback.client.RouteClient;
import com.saferoute.feedback.entity.TypeCible;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Vérifie que la cible existe auprès du service qui la possède (404 / 403 / 503 sinon).
 * feedback.verification-cibles=false : vérification désactivée, pour faire tourner le MS6 seul
 * (sans MS2 ni MS3). Mettre true quand les services de l'équipe sont lancés.
 * Les zones ont leur propre réglage, activé par défaut : feedback.verification-zones.
 */
@Component
public class TargetVerifier {

    private final IncidentClient incidents;
    private final RouteClient routes;
    private final RiskZoneClient zones;
    private final boolean enabled;
    private final boolean zonesEnabled;

    public TargetVerifier(IncidentClient incidents, RouteClient routes, RiskZoneClient zones,
                          @Value("${feedback.verification-cibles:true}") boolean enabled,
                          @Value("${feedback.verification-zones:true}") boolean zonesEnabled) {
        this.incidents = incidents;
        this.routes = routes;
        this.zones = zones;
        this.enabled = enabled;
        this.zonesEnabled = zonesEnabled;
    }

    public void verify(TypeCible type, String cibleId) {
        if (!(type == TypeCible.ZONE ? zonesEnabled : enabled)) return;
        switch (type) {
            case INCIDENT -> {
                if (!"VALIDE".equals(incidents.get(toLong(cibleId)).statut()))
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "l'incident n'est pas validé");
            }
            case ROUTE -> routes.get(toLong(cibleId));
            case ZONE -> zones.get(cibleId);
        }
    }

    private static Long toLong(String id) {
        try {
            return Long.valueOf(id);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("cibleId doit être un nombre pour INCIDENT et ROUTE");
        }
    }
}
