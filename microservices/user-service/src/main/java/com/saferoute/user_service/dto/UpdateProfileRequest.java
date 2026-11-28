package com.saferoute.user_service.dto;

import com.saferoute.user_service.model.ModeTransport;
import jakarta.validation.constraints.Email;

/**
 * Corps de PUT /api/users/me : l'utilisateur modifie son propre profil.
 */
public record UpdateProfileRequest(
		String firstName,
		String lastName,
		@Email String email,
		String city,
		boolean avoidNight,
		ModeTransport preferredMode) {
}
