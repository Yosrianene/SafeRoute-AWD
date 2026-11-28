package com.saferoute.user_service.repository;

import com.saferoute.user_service.model.UserProfile;
import com.saferoute.user_service.model.UserStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Accès à la table user_profile. Spring Data génère les requêtes à partir du nom des méthodes.
 */
public interface UserProfileRepository extends JpaRepository<UserProfile, Long> {

	// SELECT * FROM user_profile WHERE keycloak_id = ?
	Optional<UserProfile> findByKeycloakId(String keycloakId);

	boolean existsByKeycloakId(String keycloakId);

	boolean existsByEmail(String email);

	// Email déjà pris par un AUTRE utilisateur ? (utilisé pour PUT /me)
	boolean existsByEmailAndKeycloakIdNot(String email, String keycloakId);

	// Filtre ?status=ACTIVE|BLOCKED de GET /api/users
	List<UserProfile> findByStatus(UserStatus status);
}
