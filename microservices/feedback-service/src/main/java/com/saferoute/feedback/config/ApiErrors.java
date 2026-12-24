package com.saferoute.feedback.config;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import javax.servlet.http.HttpServletRequest;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Toutes les erreurs au format Problem Details (RFC 7807), Content-Type application/problem+json :
 * champs type, title, status, detail, instance (+ errors pour la validation).
 * Spring Boot 2.7 n'a pas encore la classe ProblemDetail : le corps est construit ici.
 * Aucune trace Java ni message SQL n'est renvoyé au client.
 */
@RestControllerAdvice
public class ApiErrors {

    /** 400 : champs invalides (ex. note hors de 1..5) ; errors = champ -> message. */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<Map<String, Object>> invalid(MethodArgumentNotValidException e, HttpServletRequest req) {
        Map<String, String> errors = new LinkedHashMap<>();
        e.getBindingResult().getFieldErrors().forEach(f -> errors.putIfAbsent(f.getField(), f.getDefaultMessage()));
        Map<String, Object> body = problem(HttpStatus.BAD_REQUEST, "Données invalides",
                "La requête contient des champs invalides.", req);
        body.put("errors", errors);
        return respond(HttpStatus.BAD_REQUEST, body);
    }

    /** 400 : paramètre du mauvais type (ex. /api/feedbacks/abc). */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<Map<String, Object>> typeMismatch(MethodArgumentTypeMismatchException e, HttpServletRequest req) {
        return respond(HttpStatus.BAD_REQUEST, problem(HttpStatus.BAD_REQUEST, "Paramètre invalide",
                "Valeur invalide pour le paramètre '" + e.getName() + "'.", req));
    }

    /** 400 : paramètre obligatoire absent (ex. /stats sans cibleId). */
    @ExceptionHandler(MissingServletRequestParameterException.class)
    ResponseEntity<Map<String, Object>> missingParam(MissingServletRequestParameterException e, HttpServletRequest req) {
        return respond(HttpStatus.BAD_REQUEST, problem(HttpStatus.BAD_REQUEST, "Paramètre manquant",
                "Le paramètre '" + e.getParameterName() + "' est obligatoire.", req));
    }

    /** 400 : corps JSON illisible (JSON mal formé, typeCible inconnu...). */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<Map<String, Object>> unreadable(HttpMessageNotReadableException e, HttpServletRequest req) {
        return respond(HttpStatus.BAD_REQUEST, problem(HttpStatus.BAD_REQUEST, "Requête invalide",
                "Le corps de la requête est illisible.", req));
    }

    /** 400 : règle métier simple (ex. cibleId non numérique). */
    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<Map<String, Object>> badRequest(IllegalArgumentException e, HttpServletRequest req) {
        return respond(HttpStatus.BAD_REQUEST, problem(HttpStatus.BAD_REQUEST, "Requête invalide", e.getMessage(), req));
    }

    /** 403 / 404 / 409 / 503 levées par le service. */
    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String, Object>> status(ResponseStatusException e, HttpServletRequest req) {
        HttpStatus status = e.getStatus();
        return respond(status, problem(status, status.getReasonPhrase(), e.getReason(), req));
    }

    /** 409 : contrainte unique (userId, typeCible, cibleId) violée en base. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<Map<String, Object>> conflict(DataIntegrityViolationException e, HttpServletRequest req) {
        return respond(HttpStatus.CONFLICT, problem(HttpStatus.CONFLICT, "Conflit",
                "Vous avez déjà donné un avis sur cette cible.", req));
    }

    private static Map<String, Object> problem(HttpStatus status, String title, String detail, HttpServletRequest req) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", "about:blank");
        body.put("title", title);
        body.put("status", status.value());
        body.put("detail", detail);
        body.put("instance", req.getRequestURI());
        return body;
    }

    private static ResponseEntity<Map<String, Object>> respond(HttpStatus status, Map<String, Object> body) {
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_PROBLEM_JSON).body(body);
    }
}
