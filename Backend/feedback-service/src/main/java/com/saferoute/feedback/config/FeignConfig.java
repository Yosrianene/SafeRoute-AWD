package com.saferoute.feedback.config;

import feign.RequestInterceptor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

/** Transmet le JWT de l'utilisateur dans chaque appel Feign (sinon 401 chez le service appelé). */
@Configuration
public class FeignConfig {

    @Bean
    RequestInterceptor bearerRelay() {
        return template -> {
            if (SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken t) {
                template.header("Authorization", "Bearer " + t.getToken().getTokenValue());
            }
        };
    }
}
