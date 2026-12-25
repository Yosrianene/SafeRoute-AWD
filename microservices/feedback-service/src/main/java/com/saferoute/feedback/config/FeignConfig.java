package com.saferoute.feedback.config;

import feign.RequestInterceptor;
import io.github.resilience4j.circuitbreaker.CircuitBreakerConfig;
import io.github.resilience4j.timelimiter.TimeLimiterConfig;
import org.springframework.cloud.circuitbreaker.resilience4j.Resilience4JCircuitBreakerFactory;
import org.springframework.cloud.circuitbreaker.resilience4j.Resilience4JConfigBuilder;
import org.springframework.cloud.client.circuitbreaker.Customizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.concurrent.DelegatingSecurityContextExecutorService;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.time.Duration;
import java.util.concurrent.Executors;

@Configuration
public class FeignConfig {

    /** Transmet le JWT de l'utilisateur dans chaque appel Feign (sinon 401 chez le service appelé). */
    @Bean
    RequestInterceptor bearerRelay() {
        return template -> {
            if (SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken t) {
                template.header("Authorization", "Bearer " + t.getToken().getTokenValue());
            }
        };
    }

    /**
     * Disjoncteur Resilience4j : l'appel Feign s'exécute dans un autre thread.
     * DelegatingSecurityContextExecutorService y recopie l'utilisateur connecté (sinon pas de JWT à relayer).
     * Délai max 3 s, au-dessus du timeout Feign de 2 s.
     */
    @Bean
    Customizer<Resilience4JCircuitBreakerFactory> circuitBreakerDefaults() {
        return factory -> {
            factory.configureExecutorService(new DelegatingSecurityContextExecutorService(Executors.newCachedThreadPool()));
            factory.configureDefault(id -> new Resilience4JConfigBuilder(id)
                    .circuitBreakerConfig(CircuitBreakerConfig.ofDefaults())
                    .timeLimiterConfig(TimeLimiterConfig.custom().timeoutDuration(Duration.ofSeconds(3)).build())
                    .build());
        };
    }
}
