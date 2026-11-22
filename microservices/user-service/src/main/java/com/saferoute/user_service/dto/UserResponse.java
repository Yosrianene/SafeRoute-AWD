package com.saferoute.user_service.dto;

import com.saferoute.user_service.model.ModeTransport;
import com.saferoute.user_service.model.Role;
import com.saferoute.user_service.model.UserProfile;
import com.saferoute.user_service.model.UserStatus;

import java.time.LocalDateTime;

/**
 * Profil renvoyé par l'API (copie de l'entité UserProfile, sans l'exposer directement).
 */
public record UserResponse(
		Long id,
		String keycloakId,
		String firstName,
		String lastName,
		String email,
		String city,
		boolean avoidNight,
		ModeTransport preferredMode,
		Role role,
		UserStatus status,
		LocalDateTime createdAt) {

	// Convertit une entité en réponse JSON
	public static UserResponse from(UserProfile p) {
		return new UserResponse(p.getId(), p.getKeycloakId(), p.getFirstName(), p.getLastName(),
				p.getEmail(), p.getCity(), p.isAvoidNight(), p.getPreferredMode(),
				p.getRole(), p.getStatus(), p.getCreatedAt());
	}
}
