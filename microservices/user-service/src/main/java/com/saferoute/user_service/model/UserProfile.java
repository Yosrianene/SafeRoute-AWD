package com.saferoute.user_service.model;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.EnumType;
import javax.persistence.Enumerated;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Index;
import javax.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Profil d'un utilisateur SafeRoute, relié à son compte Keycloak par keycloakId.
 * Table générée : user_profile (email unique, plusieurs NULL autorisés).
 */
@Entity
@Table(indexes = @Index(name = "uk_user_profile_email", columnList = "email", unique = true))
@Getter
@Setter
public class UserProfile {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	// Identifiant de l'utilisateur dans Keycloak (unique et obligatoire)
	@Column(nullable = false, unique = true)
	private String keycloakId;

	private String firstName;

	private String lastName;

	private String email;

	private String city;

	// true = l'utilisateur préfère éviter les trajets de nuit
	private boolean avoidNight;

	// Enregistré en texte (ex. "VELO") plutôt qu'en numéro
	@Enumerated(EnumType.STRING)
	private ModeTransport preferredMode;

	// La valeur par défaut SQL remplit les lignes qui existaient avant l'ajout de la colonne
	@Enumerated(EnumType.STRING)
	@Column(columnDefinition = "varchar(20) default 'USER'")
	private Role role = Role.USER;

	@Enumerated(EnumType.STRING)
	@Column(columnDefinition = "varchar(20) default 'ACTIVE'")
	private UserStatus status = UserStatus.ACTIVE;

	private LocalDateTime createdAt = LocalDateTime.now();
}
