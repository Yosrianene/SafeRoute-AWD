package com.saferoute.user_service.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

/**
 * Contact d'urgence d'un utilisateur (personne à prévenir en cas de problème).
 * Table générée : emergency_contact.
 */
@Entity
@Getter
@Setter
public class EmergencyContact {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotBlank
	private String name;

	@NotBlank
	private String phone;

	// Lien avec l'utilisateur (ex. "frere", "mere", "ami")
	private String relation;

	// Propriétaire du contact. @JsonIgnore évite une boucle infinie dans le JSON.
	@ManyToOne(optional = false)
	@JoinColumn(name = "user_id")
	@JsonIgnore
	private UserProfile user;
}
