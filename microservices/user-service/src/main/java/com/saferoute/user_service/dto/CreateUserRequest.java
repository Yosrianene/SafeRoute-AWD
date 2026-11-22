package com.saferoute.user_service.dto;

import com.saferoute.user_service.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Corps de POST /api/users : un administrateur ajoute un utilisateur.
 * Si role est absent, l'utilisateur est créé avec le rôle USER.
 */
public record CreateUserRequest(
		@NotBlank String keycloakId,
		String firstName,
		String lastName,
		@Email String email,
		String city,
		Role role) {
}
