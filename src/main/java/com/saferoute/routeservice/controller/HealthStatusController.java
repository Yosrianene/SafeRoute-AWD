package com.saferoute.routeservice.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.Map;

/**
 * Endpoint proxy de santé — permet au Frontend Angular de vérifier
 * l'état de Eureka et du Route Service sans problèmes CORS.
 */
@RestController
@RequestMapping("/api/routes/status")
public class HealthStatusController {

    private final WebClient webClient;

    public HealthStatusController(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder.build();
    }

    /**
     * GET /api/status/self
     * Retourne le statut du route-service lui-même.
     */
    @GetMapping("/self")
    public Mono<ResponseEntity<Map<String, Object>>> selfStatus() {
        return Mono.just(ResponseEntity.ok(Map.of(
            "service", "route-service",
            "status", "UP",
            "port", 8082
        )));
    }

    /**
     * GET /api/status/eureka
     * Vérifie si Eureka est accessible depuis le backend et retourne le statut.
     */
    @GetMapping("/eureka")
    public Mono<ResponseEntity<Map<String, Object>>> eurekaStatus() {
        return webClient.get()
            .uri("http://localhost:8761/actuator/health")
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
