package com.saferoute.routeservice.config;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cloud.client.loadbalancer.reactive.ReactorLoadBalancerExchangeFilterFunction;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.publisher.Mono;

/**
 * Demande à user-service si le compte connecté est bloqué (même règle que incident-service, en WebFlux).
 * La réponse est gardée 10 secondes pour ne pas l'interroger à chaque clic.
 */
@Component
public class CompteClient {

    private static final Logger log = LoggerFactory.getLogger(CompteClient.class);
    private static final Duration DUREE_CACHE = Duration.ofSeconds(10);

    private record Etat(boolean bloque, Instant expiration) {}

    private final WebClient http;
    private final Map<String, Etat> cache = new ConcurrentHashMap<>();

    /** loadBalancer trouve user-service par son nom, via Eureka. */
    @Autowired
    public CompteClient(ReactorLoadBalancerExchangeFilterFunction loadBalancer) {
        this(WebClient.builder().filter(loadBalancer).build());
    }

    CompteClient(WebClient http) {
        this.http = http;
    }

    public Mono<Boolean> estBloque(Jwt jwt) {
        String id = jwt.getSubject();
        Etat etat = cache.get(id);
        if (etat != null && etat.expiration().isAfter(Instant.now())) {
            return Mono.just(etat.bloque());
        }
        return demander(jwt)
                .timeout(Duration.ofSeconds(2))
                .doOnNext(bloque -> {
                    cache.values().removeIf(e -> !e.bloque() && e.expiration().isBefore(Instant.now()));
                    cache.put(id, new Etat(bloque, Instant.now().plus(DUREE_CACHE)));
                })
                .onErrorResume(e -> {
                    // user-service arrêté : on garde la dernière réponse connue, sinon on laisse passer
                    log.warn("Statut du compte non vérifié, user-service ne répond pas : {}", e.getMessage());
                    return Mono.just(etat != null && etat.bloque());
                });
    }

    private Mono<Boolean> demander(Jwt jwt) {
        return http.get().uri("http://user-service/api/users/{id}", jwt.getSubject())
                .headers(h -> h.setBearerAuth(jwt.getTokenValue()))
                .retrieve()
                .bodyToMono(Map.class)
                .map(profil -> "BLOCKED".equals(profil.get("status")))
                .defaultIfEmpty(false)
                .onErrorResume(WebClientResponseException.Forbidden.class, e -> Mono.just(true))
                .onErrorResume(WebClientResponseException.NotFound.class, e -> Mono.just(false)); // pas encore de profil
    }
}
