package com.saferoute.user_service.dto;

import com.saferoute.user_service.model.ModeTransport;
import com.saferoute.user_service.model.Role;

/**
 * Données de la "page d'accueil" renvoyées par GET /api/users/me/home.
 */
public record HomeResponse(
		String firstName,
		String city,
		ModeTransport preferredMode,
		boolean avoidNight,
		Role role,
		long emergencyContactCount) {
}
