package com.saferoute.gateway.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Contrôleur de repli (Fallback) pour le Circuit Breaker Resilience4j (Atelier 6 — Bonus Résilience).
 * Renvoie une réponse JSON dégradée propre (503 Service Unavailable) lorsque MS4 SoS Service est indisponible.
 */
@RestController
@RequestMapping("/fallback")
public class FallbackController {

    @RequestMapping("/sos")
    public Mono<ResponseEntity<Map<String, Object>>> sosFallback() {
        return buildFallbackResponse(
                "sos-service",
                "Service SOS (MS4) temporairement indisponible. Veuillez réessayer dans quelques instants."
        );
    }

    @RequestMapping("/emergency")
    public Mono<ResponseEntity<Map<String, Object>>> emergencyFallback() {
        return buildFallbackResponse(
                "sos-service (emergency)",
                "Module Contacts d'urgence temporairement indisponible. Veuillez réessayer dans quelques instants."
        );
    }

    private Mono<ResponseEntity<Map<String, Object>>> buildFallbackResponse(String service, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("service", service);
        body.put("status", HttpStatus.SERVICE_UNAVAILABLE.value());
        body.put("message", message);
        body.put("degraded", true);
        body.put("timestamp", Instant.now().toString());
        return Mono.just(ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body));
    }
}
