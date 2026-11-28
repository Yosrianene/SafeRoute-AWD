package com.saferoute.user_service.dto;

import com.saferoute.user_service.model.EmergencyContact;

/**
 * Contact d'urgence renvoyé par l'API.
 */
public record ContactResponse(Long id, String name, String phone, String relation) {

	public static ContactResponse from(EmergencyContact c) {
		return new ContactResponse(c.getId(), c.getName(), c.getPhone(), c.getRelation());
	}
}
