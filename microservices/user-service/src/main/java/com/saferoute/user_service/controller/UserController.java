package com.saferoute.user_service.controller;

import com.saferoute.user_service.dto.ContactRequest;
import com.saferoute.user_service.dto.ContactResponse;
import com.saferoute.user_service.dto.CreateUserRequest;
import com.saferoute.user_service.dto.HomeResponse;
import com.saferoute.user_service.dto.RegisterRequest;
import com.saferoute.user_service.dto.RoleRequest;
import com.saferoute.user_service.dto.UpdateProfileRequest;
import com.saferoute.user_service.dto.UserResponse;
import com.saferoute.user_service.messaging.UserEventPublisher;
import com.saferoute.user_service.model.EmergencyContact;
import com.saferoute.user_service.model.Role;
import com.saferoute.user_service.model.UserProfile;
import com.saferoute.user_service.model.UserStatus;
import com.saferoute.user_service.repository.EmergencyContactRepository;
import com.saferoute.user_service.repository.UserProfileRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

/**
 * API REST des utilisateurs : inscription, profil (/me), rôles, blocage et contacts d'urgence.
 * Séance 8 (Keycloak) : l'identité vient du token JWT.
 *   - jwt.getSubject() = keycloakId de l'appelant
 *   - le rôle (USER / ADMIN) est lu dans le claim realm_access.roles du token
 */
@RestController
@RequestMapping("/api/users")
@Tag(name = "Utilisateurs", description = "Profils, rôles, blocage et contacts d'urgence")
public class UserController {

	private final UserProfileRepository userRepository;
	private final EmergencyContactRepository contactRepository;
	private final UserEventPublisher eventPublisher;

	// Injection par constructeur : Spring fournit les deux repositories et le publisher RabbitMQ
	public UserController(UserProfileRepository userRepository, EmergencyContactRepository contactRepository,
			UserEventPublisher eventPublisher) {
		this.userRepository = userRepository;
		this.contactRepository = contactRepository;
		this.eventPublisher = eventPublisher;
	}

	// =====================  Inscription et administration  =====================

	@Operation(summary = "Inscription du citoyen connecté (token requis)",
			description = "Crée le profil local de l'utilisateur authentifié (keycloakId = sub du token). Rôle USER, statut ACTIVE. 409 si le profil ou l'email existe déjà.")
	@PostMapping("/register")
	public ResponseEntity<UserResponse> register(
			@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody RegisterRequest request) {
		String uid = jwt.getSubject();
		if (userRepository.existsByKeycloakId(uid)) {
			throw error(HttpStatus.CONFLICT, "Un profil existe déjà pour l'utilisateur " + uid);
		}
		if (userRepository.existsByEmail(request.email())) {
			throw error(HttpStatus.CONFLICT, "Cet email est déjà utilisé : " + request.email());
		}
		UserProfile profile = new UserProfile();
		profile.setKeycloakId(uid);
		profile.setFirstName(request.firstName());
		profile.setLastName(request.lastName());
		profile.setEmail(request.email());
		profile.setCity(request.city());
		profile.setPreferredMode(request.preferredMode());
		profile.setAvoidNight(request.avoidNight());
		profile.setRole(Role.USER);              // forcé : un citoyen ne choisit pas son rôle
		profile.setStatus(UserStatus.ACTIVE);
		return ResponseEntity.status(HttpStatus.CREATED).body(UserResponse.from(userRepository.save(profile)));
	}

	@Operation(summary = "Ajouter un utilisateur (ADMIN)", description = "201 si créé, 409 si le keycloakId ou l'email existe déjà.")
	@PostMapping
	public ResponseEntity<UserResponse> createUser(
			@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody CreateUserRequest request) {
		requireAdmin(roleOf(jwt));
		if (userRepository.existsByKeycloakId(request.keycloakId())) {
			throw error(HttpStatus.CONFLICT, "Un profil existe déjà pour l'utilisateur " + request.keycloakId());
		}
		if (request.email() != null && userRepository.existsByEmail(request.email())) {
			throw error(HttpStatus.CONFLICT, "Cet email est déjà utilisé : " + request.email());
		}
		UserProfile profile = new UserProfile();
		profile.setKeycloakId(request.keycloakId());
		profile.setFirstName(request.firstName());
		profile.setLastName(request.lastName());
		profile.setEmail(request.email());
		profile.setCity(request.city());
		profile.setRole(request.role() != null ? request.role() : Role.USER);
		profile.setStatus(UserStatus.ACTIVE);
		return ResponseEntity.status(HttpStatus.CREATED).body(UserResponse.from(userRepository.save(profile)));
	}

	@Operation(summary = "Lister les profils (ADMIN)", description = "Filtre optionnel : ?status=ACTIVE ou ?status=BLOCKED")
	@GetMapping
	public List<UserResponse> getAll(
			@AuthenticationPrincipal Jwt jwt,
			@RequestParam(required = false) UserStatus status) {
		requireAdmin(roleOf(jwt));
		List<UserProfile> users = (status == null) ? userRepository.findAll() : userRepository.findByStatus(status);
		return users.stream().map(UserResponse::from).toList();
	}

	@Operation(summary = "Voir un profil", description = "ADMIN : n'importe quel profil. USER : seulement le sien (403 sinon). {id} = keycloakId.")
	@GetMapping("/{id}")
	public UserResponse getById(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable String id) {
		String uid = jwt.getSubject();
		if (!isAdmin(roleOf(jwt))) {
			if (!id.equals(uid)) {
				throw error(HttpStatus.FORBIDDEN, "Vous ne pouvez consulter que votre propre profil");
			}
			requireCallerNotBlocked(uid);
		}
		return UserResponse.from(findOr404(id));
	}

	@Operation(summary = "Bloquer un utilisateur (ADMIN)", description = "Passe le statut à BLOCKED. Un admin ne peut pas se bloquer lui-même (400).")
	@PutMapping("/{id}/block")
	public UserResponse block(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable String id) {
		requireAdmin(roleOf(jwt));
		if (id.equals(jwt.getSubject())) {
			throw error(HttpStatus.BAD_REQUEST, "Un administrateur ne peut pas se bloquer lui-même");
		}
		UserProfile profile = findOr404(id);
		profile.setStatus(UserStatus.BLOCKED);
		UserProfile saved = userRepository.save(profile);
		eventPublisher.publishUserBlocked(id);
		return UserResponse.from(saved);
	}

	@Operation(summary = "Débloquer un utilisateur (ADMIN)", description = "Passe le statut à ACTIVE.")
	@PutMapping("/{id}/unblock")
	public UserResponse unblock(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable String id) {
		requireAdmin(roleOf(jwt));
		UserProfile profile = findOr404(id);
		profile.setStatus(UserStatus.ACTIVE);
		return UserResponse.from(userRepository.save(profile));
	}

	@Operation(summary = "Changer le rôle d'un utilisateur (ADMIN)", description = "Corps : {\"role\":\"ADMIN\"} ou {\"role\":\"USER\"}")
	@PutMapping("/{id}/role")
	public UserResponse changeRole(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable String id,
			@Valid @RequestBody RoleRequest request) {
		requireAdmin(roleOf(jwt));
		UserProfile profile = findOr404(id);
		profile.setRole(request.role());
		return UserResponse.from(userRepository.save(profile));
	}

	// =====================  Profil de l'appelant (/me)  =====================

	@Operation(summary = "Mon profil", description = "Crée le profil s'il n'existe pas. 403 si le compte est bloqué.")
	@GetMapping("/me")
	public UserResponse getMe(@AuthenticationPrincipal Jwt jwt) {
		return UserResponse.from(currentActiveUser(jwt.getSubject()));
	}

	@Operation(summary = "Modifier mon profil", description = "403 si le compte est bloqué, 409 si l'email appartient à un autre utilisateur.")
	@PutMapping("/me")
	public UserResponse updateMe(
			@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody UpdateProfileRequest request) {
		String uid = jwt.getSubject();
		UserProfile profile = currentActiveUser(uid);
		if (request.email() != null && userRepository.existsByEmailAndKeycloakIdNot(request.email(), uid)) {
			throw error(HttpStatus.CONFLICT, "Cet email est déjà utilisé : " + request.email());
		}
		profile.setFirstName(request.firstName());
		profile.setLastName(request.lastName());
		profile.setEmail(request.email());
		profile.setCity(request.city());
		profile.setAvoidNight(request.avoidNight());
		profile.setPreferredMode(request.preferredMode());
		return UserResponse.from(userRepository.save(profile));
	}

	@Operation(summary = "Page d'accueil", description = "Prénom, ville, mode préféré, nuit, rôle et nombre de contacts d'urgence. 403 si bloqué.")
	@GetMapping("/me/home")
	public HomeResponse home(@AuthenticationPrincipal Jwt jwt) {
		String uid = jwt.getSubject();
		UserProfile profile = currentActiveUser(uid);
		long contacts = contactRepository.countByUserKeycloakId(uid);
		return new HomeResponse(profile.getFirstName(), profile.getCity(), profile.getPreferredMode(),
				profile.isAvoidNight(), profile.getRole(), contacts);
	}

	// =====================  Contacts d'urgence  =====================

	@Operation(summary = "Contacts d'urgence d'un utilisateur", description = "{id} = keycloakId. Autorisé : le propriétaire ou un ADMIN (403 sinon, 404 si l'utilisateur n'existe pas).")
	@GetMapping("/{id}/contacts")
	public List<ContactResponse> getContacts(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable String id) {
		// TODO (séance 6) : MS4 (SoS) appellera cet endpoint via OpenFeign (lb://user-service) en transmettant le token JWT.
		String uid = jwt.getSubject();
		requireCallerNotBlocked(uid);
		if (!isAdmin(roleOf(jwt)) && !id.equals(uid)) {
			throw error(HttpStatus.FORBIDDEN, "Vous ne pouvez consulter que vos propres contacts");
		}
		findOr404(id);
		return contactRepository.findByUserKeycloakId(id).stream().map(ContactResponse::from).toList();
	}

	@Operation(summary = "Ajouter un contact d'urgence", description = "201 si créé, 400 si name ou phone manque, 403 si bloqué.")
	@PostMapping("/me/contacts")
	public ResponseEntity<ContactResponse> addContact(
			@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody ContactRequest request) {
		UserProfile profile = currentActiveUser(jwt.getSubject());
		EmergencyContact contact = new EmergencyContact();
		contact.setName(request.name());
		contact.setPhone(request.phone());
		contact.setRelation(request.relation());
		contact.setUser(profile);
		return ResponseEntity.status(HttpStatus.CREATED).body(ContactResponse.from(contactRepository.save(contact)));
	}

	@Operation(summary = "Supprimer un de mes contacts", description = "204 si supprimé, 404 si absent ou pas à moi, 403 si bloqué.")
	@DeleteMapping("/me/contacts/{contactId}")
	public ResponseEntity<Void> deleteContact(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long contactId) {
		String uid = jwt.getSubject();
		requireCallerNotBlocked(uid);
		EmergencyContact contact = contactRepository.findById(contactId).orElse(null);
		if (contact == null || !contact.getUser().getKeycloakId().equals(uid)) {
			throw error(HttpStatus.NOT_FOUND, "Contact introuvable : " + contactId);
		}
		contactRepository.delete(contact);
		return ResponseEntity.noContent().build();
	}

	// =====================  Méthodes utilitaires  =====================

	// Lit le rôle dans le token : "ADMIN" si realm_access.roles contient "ADMIN", sinon "USER"
	private String roleOf(Jwt jwt) {
		Object realmAccess = jwt.getClaim("realm_access");
		if (realmAccess instanceof Map<?, ?> map
				&& map.get("roles") instanceof List<?> roles
				&& roles.contains("ADMIN")) {
			return "ADMIN";
		}
		return "USER";
	}

	private boolean isAdmin(String role) {
		return "ADMIN".equals(role);
	}

	private void requireAdmin(String role) {
		if (!isAdmin(role)) {
			throw error(HttpStatus.FORBIDDEN, "Accès réservé aux administrateurs (rôle ADMIN dans le token)");
		}
	}

	private void requireActive(UserProfile profile) {
		if (profile.getStatus() == UserStatus.BLOCKED) {
			throw error(HttpStatus.FORBIDDEN, "Votre compte est bloqué. Contactez un administrateur.");
		}
	}

	// Vérifie le statut de l'appelant sans créer de profil
	private void requireCallerNotBlocked(String uid) {
		userRepository.findByKeycloakId(uid).ifPresent(this::requireActive);
	}

	// Cherche le profil par keycloakId, et le crée s'il n'existe pas encore
	private UserProfile getOrCreate(String uid) {
		UserProfile profile = userRepository.findByKeycloakId(uid).orElse(null);
		if (profile == null) {
			profile = new UserProfile();
			profile.setKeycloakId(uid);
			profile = userRepository.save(profile);
		}
		return profile;
	}

	// Profil de l'appelant (créé si besoin), refusé s'il est bloqué : utilisé par tous les endpoints /me
	private UserProfile currentActiveUser(String uid) {
		UserProfile profile = getOrCreate(uid);
		requireActive(profile);
		return profile;
	}

	private UserProfile findOr404(String keycloakId) {
		return userRepository.findByKeycloakId(keycloakId)
				.orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Utilisateur introuvable : " + keycloakId));
	}

	// Erreur HTTP transformée en JSON { status, message } par ApiExceptionHandler
	private static ResponseStatusException error(HttpStatus status, String message) {
		return new ResponseStatusException(status, message);
	}
}
