package com.saferoute.notificationservice.controller;

import com.saferoute.notificationservice.dto.SubscriptionRequest;
import com.saferoute.notificationservice.dto.SubscriptionResponse;
import com.saferoute.notificationservice.service.SubscriptionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/subscriptions")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Subscriptions", description = "Gestion des abonnements par zone géographique")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    private String getUserId(Jwt jwt) {
        return jwt != null ? jwt.getSubject() : "test-user";
    }

    @GetMapping
    @Operation(summary = "Lister mes abonnements aux zones")
    public Flux<SubscriptionResponse> getMySubscriptions(@AuthenticationPrincipal Jwt jwt) {
        return subscriptionService.getMySubscriptions(getUserId(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "S'abonner à une zone")
    public Mono<SubscriptionResponse> subscribe(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody SubscriptionRequest request) {
        return subscriptionService.subscribe(getUserId(jwt), request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Se désabonner d'une zone")
    public Mono<Void> unsubscribe(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String id) {
        return subscriptionService.unsubscribe(id, getUserId(jwt));
    }
}
