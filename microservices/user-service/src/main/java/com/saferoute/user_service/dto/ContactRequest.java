package com.saferoute.user_service.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Corps de POST /api/users/me/contacts : nouveau contact d'urgence.
 */
public record ContactRequest(
		@NotBlank String name,
		@NotBlank String phone,
		String relation) {
}
