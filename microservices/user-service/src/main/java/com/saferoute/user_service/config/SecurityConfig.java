package com.saferoute.user_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Sécurité de MS1 (séance 8 Keycloak).
 * Chaque requête doit porter un token JWT valide émis par Keycloak (realm "saferoute"),
 * sauf Swagger et Actuator qui restent ouverts.
 * Le contrôle fin des rôles (USER / ADMIN) est fait dans le UserController.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                // API REST sans session ni formulaire : on désactive CSRF et on reste "stateless"
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // Documentation et supervision : accessibles sans token
                        .requestMatchers(
                                "/swagger-ui/**",
                                "/swagger-ui.html",
                                "/v3/api-docs/**",
                                "/actuator/**").permitAll()
                        // Tout le reste (/api/users/**) exige un token valide
                        .anyRequest().authenticated())
                // Active la vérification des tokens JWT (clés récupérées via issuer-uri dans application.properties)
                .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()));
        return http.build();
    }
}