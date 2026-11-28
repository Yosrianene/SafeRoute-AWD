package com.saferoute.user_service.controller;

import com.saferoute.user_service.dto.ErrorResponse;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.util.stream.Collectors;

/**
 * Transforme les erreurs en JSON simple { "status": ..., "message": ... } (400, 403, 404, 409).
 */
@RestControllerAdvice
public class ApiExceptionHandler {

	// Erreurs levées volontairement dans le contrôleur (403, 404, 409, 400...)
	@ExceptionHandler(ResponseStatusException.class)
	public ResponseEntity<ErrorResponse> handleStatus(ResponseStatusException ex) {
		int code = ex.getStatusCode().value();
		return ResponseEntity.status(code).body(new ErrorResponse(code, ex.getReason()));
	}

	// @Valid a échoué : on liste les champs invalides
	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
		String message = ex.getBindingResult().getFieldErrors().stream()
				.map(e -> e.getField() + " : " + e.getDefaultMessage())
				.collect(Collectors.joining(", "));
		return build(HttpStatus.BAD_REQUEST, message);
	}

	// JSON mal formé, valeur d'enum inconnue (ex. "role":"CHEF") ou paramètre invalide (ex. ?status=XYZ)
	@ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
	public ResponseEntity<ErrorResponse> handleBadInput(Exception ex) {
		return build(HttpStatus.BAD_REQUEST, "Requête invalide : vérifiez le JSON et les valeurs envoyées");
	}

	// Contrainte unique violée en base (ex. deux inscriptions simultanées avec le même email)
	@ExceptionHandler(DataIntegrityViolationException.class)
	public ResponseEntity<ErrorResponse> handleConflict(DataIntegrityViolationException ex) {
		return build(HttpStatus.CONFLICT, "Conflit : cette donnée existe déjà");
	}

	private ResponseEntity<ErrorResponse> build(HttpStatus status, String message) {
		return ResponseEntity.status(status).body(new ErrorResponse(status.value(), message));
	}
}
