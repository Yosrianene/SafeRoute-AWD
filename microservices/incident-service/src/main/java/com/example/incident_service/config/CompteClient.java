package com.example.incident_service.config;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

/**
 * Demande à user-service si le compte connecté est bloqué.
 * La réponse est gardée 10 secondes pour ne pas l'interroger à chaque clic.
 */
@Component
public class CompteClient {

    private static final Logger log = LoggerFactory.getLogger(CompteClient.class);
    private static final Duration DUREE_CACHE = Duration.ofSeconds(10);

    private record Etat(boolean bloque, Instant expiration) {}

    private final RestTemplate http;
    private final Map<String, Etat> cache = new ConcurrentHashMap<>();

    public CompteClient(RestTemplate userServiceClient) {
        this.http = userServiceClient;
    }

    public boolean estBloque(Jwt jwt) {
        Etat etat = cache.get(jwt.getSubject());
        if (etat != null && etat.expiration().isAfter(Instant.now())) {
            return etat.bloque();
        }
        boolean bloque;
        try {
            bloque = demander(jwt);
        } catch (RuntimeException e) {
            // user-service arrêté : on garde la dernière réponse connue, sinon on laisse passer
            log.warn("Statut du compte non vérifié, user-service ne répond pas : {}", e.getMessage());
            return etat != null && etat.bloque();
        }
        cache.values().removeIf(e -> !e.bloque() && e.expiration().isBefore(Instant.now()));
        cache.put(jwt.getSubject(), new Etat(bloque, Instant.now().plus(DUREE_CACHE)));
        return bloque;
    }

    private boolean demander(Jwt jwt) {
        HttpHeaders entetes = new HttpHeaders();
        entetes.setBearerAuth(jwt.getTokenValue());
        try {
            Map<?, ?> profil = http.exchange("http://user-service/api/users/{id}", HttpMethod.GET,
                    new HttpEntity<>(entetes), Map.class, jwt.getSubject()).getBody();
            return profil != null && "BLOCKED".equals(profil.get("status"));
        } catch (HttpClientErrorException.Forbidden e) {
            return true;
        } catch (HttpClientErrorException.NotFound e) {
            return false; // pas encore de profil
        }
    }
}
