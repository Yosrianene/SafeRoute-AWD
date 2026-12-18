package com.saferoute.routeservice.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.Map;
import java.util.Objects;

/**
 * Endpoint proxy de santé — permet au Frontend Angular de vérifier
 * l'état de Eureka et du Route Service sans problèmes CORS.
 */
@RestController
@RequestMapping("/api/routes/status")
public class HealthStatusController {

    private final WebClient webClient;
    private final int serverPort;
    private final String eurekaHealthUrl;

    public HealthStatusController(
            WebClient.Builder webClientBuilder,
            @Value("${server.port:8082}") int serverPort,
            @Value("${eureka.client.service-url.defaultZone:http://localhost:8761/eureka/}") String eurekaZone) {
        this.webClient = webClientBuilder.build();
        this.serverPort = serverPort;
        String base = eurekaZone.replaceAll("/eureka/?$", "");
        this.eurekaHealthUrl = base + "/actuator/health";
    }

    /**
     * GET /api/routes/status/self
     * Retourne le statut du route-service lui-même.
     */
    @GetMapping("/self")
    public Mono<ResponseEntity<Map<String, Object>>> selfStatus() {
        return Mono.just(ResponseEntity.ok(Map.of(
            "service", "route-service",
            "status", "UP",
            "port", serverPort
        )));
    }

    /**
     * GET /api/routes/status/eureka
     * Vérifie si Eureka est accessible depuis le backend et retourne le statut.
     */
    @GetMapping("/eureka")
    public Mono<ResponseEntity<Map<String, Object>>> eurekaStatus() {
        return webClient.get()
            .uri(Objects.requireNonNull(eurekaHealthUrl))
            .retrieve()
            .bodyToMono(Map.class)
            .timeout(Duration.ofSeconds(3))
            .map(body -> ResponseEntity.ok(Map.of(
                "service", "eureka-server",
                "status", "UP",
                "details", body
            )))
            .onErrorResume(e -> Mono.just(ResponseEntity.ok(Map.of(
                "service", "eureka-server",
                "status", "DOWN",
                "error", e.getMessage() != null ? e.getMessage() : "unreachable"
            ))));
    }
}
