package com.saferoute.user_service.dto;

import com.saferoute.user_service.model.ModeTransport;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Corps de POST /api/users/register : un citoyen crée son profil.
 * Le keycloakId n'est pas dans le corps : il vient de l'en-tête X-User-Id.
 */
public record RegisterRequest(
		@NotBlank String firstName,
		@NotBlank String lastName,
		@NotBlank @Email String email,
		String city,
		ModeTransport preferredMode,
		boolean avoidNight) {
}
