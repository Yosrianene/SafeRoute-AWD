package com.saferoute.routeservice.config;

import java.time.Duration;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cloud.client.loadbalancer.reactive.ReactorLoadBalancerExchangeFilterFunction;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

/** Lit les zones à risque de MS5 (riskzone-service) avec le token de l'utilisateur connecté. */
@Component
public class RiskZoneClient {

    private static final Logger log = LoggerFactory.getLogger(RiskZoneClient.class);

    /** riskScore : de 0 (sûr) à 100 (dangereux). */
    public record Zone(String id, double latitude, double longitude, double radiusMeters, int riskScore) {}

    private final WebClient http;

    /** loadBalancer trouve riskzone-service par son nom, via Eureka. */
    @Autowired
    public RiskZoneClient(ReactorLoadBalancerExchangeFilterFunction loadBalancer) {
        this(WebClient.builder().filter(loadBalancer).build());
    }

    RiskZoneClient(WebClient http) {
        this.http = http;
    }

    /** Erreur 503 si MS5 ne répond pas : un score inventé serait dangereux. */
    public Mono<List<Zone>> zones() {
        return ReactiveSecurityContextHolder.getContext()
                .filter(c -> c.getAuthentication() != null && c.getAuthentication().getPrincipal() instanceof Jwt)
                .map(c -> (Jwt) c.getAuthentication().getPrincipal())
                .flatMap(this::demander)
                .switchIfEmpty(Mono.error(RiskZoneClient::indisponible));
    }

    private Mono<List<Zone>> demander(Jwt jwt) {
        return http.get().uri("http://riskzone-service/api/risk-zones")
                .headers(h -> h.setBearerAuth(jwt.getTokenValue()))
                .retrieve()
                .bodyToFlux(Zone.class)
                .collectList()
                .timeout(Duration.ofSeconds(2))
                .onErrorMap(e -> {
                    log.warn("riskzone-service ne répond pas : {}", e.getMessage());
                    return indisponible();
                });
    }

    private static ResponseStatusException indisponible() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Zones à risque indisponibles : le score de sécurité ne peut pas être calculé, réessayez.");
    }
}
