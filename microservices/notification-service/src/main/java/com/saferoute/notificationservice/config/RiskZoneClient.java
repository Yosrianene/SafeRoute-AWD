package com.saferoute.notificationservice.config;

import com.saferoute.notificationservice.exception.ResourceNotFoundException;
import java.time.Duration;
import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cloud.client.loadbalancer.reactive.ReactorLoadBalancerExchangeFilterFunction;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

/** Lit les zones à risque de MS5 (riskzone-service) avec le token de l'utilisateur connecté. */
@Slf4j
@Component
public class RiskZoneClient {

    /** riskScore : de 0 (sûr) à 100 (dangereux) ; level : FAIBLE, MOYEN ou ELEVE. */
    public record Zone(String id, double latitude, double longitude, int riskScore, String level) {}

    private final WebClient http;

    /** loadBalancer trouve riskzone-service par son nom, via Eureka. */
    @Autowired
    public RiskZoneClient(ReactorLoadBalancerExchangeFilterFunction loadBalancer) {
        this(WebClient.builder().filter(loadBalancer).build());
    }

    RiskZoneClient(WebClient http) {
        this.http = http;
    }

    public Mono<List<Zone>> zones() {
        return token().flatMap(jwt -> http.get().uri("http://riskzone-service/api/risk-zones")
                        .headers(h -> h.setBearerAuth(jwt)).retrieve().bodyToFlux(Zone.class).collectList())
                .timeout(Duration.ofSeconds(3))
                .onErrorMap(RiskZoneClient::indisponible);
    }

    /** Erreur 404 si la zone n'existe pas, 503 si MS5 ne répond pas. */
    public Mono<Zone> zone(String id) {
        return token().flatMap(jwt -> http.get().uri("http://riskzone-service/api/risk-zones/{id}", id)
                        .headers(h -> h.setBearerAuth(jwt)).retrieve().bodyToMono(Zone.class))
                .timeout(Duration.ofSeconds(3))
                .onErrorMap(e -> e instanceof WebClientResponseException.NotFound
                        ? new ResourceNotFoundException("Zone à risque introuvable : " + id) : indisponible(e));
    }

    private static Mono<String> token() {
        return ReactiveSecurityContextHolder.getContext()
                .filter(c -> c.getAuthentication() != null && c.getAuthentication().getPrincipal() instanceof Jwt)
                .map(c -> ((Jwt) c.getAuthentication().getPrincipal()).getTokenValue())
                .switchIfEmpty(Mono.error(() -> new IllegalStateException("aucun token à transmettre")));
    }

    private static Throwable indisponible(Throwable e) {
        log.warn("riskzone-service ne répond pas : {}", e.getMessage());
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Zones à risque indisponibles, réessayez.");
    }
}
