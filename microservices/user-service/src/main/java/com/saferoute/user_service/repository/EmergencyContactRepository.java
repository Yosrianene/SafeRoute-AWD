package com.saferoute.user_service.repository;

import com.saferoute.user_service.model.EmergencyContact;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Accès à la table emergency_contact.
 */
public interface EmergencyContactRepository extends JpaRepository<EmergencyContact, Long> {

	// Contacts dont l'utilisateur (champ "user") a ce keycloakId
	List<EmergencyContact> findByUserKeycloakId(String keycloakId);

	// Nombre de contacts d'un utilisateur (pour /me/home)
	long countByUserKeycloakId(String keycloakId);
}
