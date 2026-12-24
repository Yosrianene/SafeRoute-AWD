package com.saferoute.feedback.client;

import feign.FeignException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Avec le disjoncteur, toute erreur (même un 404) déclenche le repli.
 * On regarde donc l'erreur d'origine pour renvoyer le bon code.
 */
final class TargetErrors {

    private TargetErrors() { }

    static ResponseStatusException from(Throwable cause) {
        if (cause instanceof FeignException.NotFound)
            return new ResponseStatusException(HttpStatus.NOT_FOUND, "cible introuvable");
        if (cause instanceof FeignException.Forbidden)
            return new ResponseStatusException(HttpStatus.FORBIDDEN, "cible non autorisée");
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "cible non vérifiable, réessayez");
    }
}
