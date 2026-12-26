package com.saferoute.routeservice.config;

import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

/** Refuse (403) les requêtes d'un compte bloqué par un administrateur. */
public class CompteBloqueFilter implements WebFilter {

    private static final String REPONSE =
            "{\"status\":403,\"message\":\"Votre compte est bloqué. Contactez un administrateur.\"}";

    private final CompteClient comptes;

    public CompteBloqueFilter(CompteClient comptes) {
        this.comptes = comptes;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        return ReactiveSecurityContextHolder.getContext()
                .filter(c -> c.getAuthentication() != null && c.getAuthentication().getPrincipal() instanceof Jwt)
                .flatMap(c -> comptes.estBloque((Jwt) c.getAuthentication().getPrincipal()))
                .defaultIfEmpty(false)
                .flatMap(bloque -> bloque ? refuser(exchange.getResponse()) : chain.filter(exchange));
    }

    private Mono<Void> refuser(ServerHttpResponse reponse) {
        reponse.setStatusCode(HttpStatus.FORBIDDEN);
        reponse.getHeaders().setContentType(MediaType.APPLICATION_JSON);
        return reponse.writeWith(Mono.fromSupplier(
                () -> reponse.bufferFactory().wrap(REPONSE.getBytes(StandardCharsets.UTF_8))));
    }
}
