package com.saferoute.routeservice.util;

import java.util.Collection;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

/** Utilisateur connecté, lu dans le token Keycloak : id = sujet du token (keycloakId). */
public record CurrentUser(String id, boolean admin) {

    public static CurrentUser from(Jwt jwt) {
        Map<String, Object> access = jwt.getClaimAsMap("realm_access");
        Object roles = access == null ? null : access.get("roles");
        boolean admin = roles instanceof Collection<?> list && list.contains("ADMIN");
        return new CurrentUser(jwt.getSubject(), admin);
    }

    /** 403 si la donnée appartient à quelqu'un d'autre (un ADMIN a accès à tout). */
    public void checkAccess(String ownerId) {
        if (!admin && !id.equals(ownerId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette donnée appartient à un autre utilisateur");
        }
    }

    public void requireAdmin() {
        if (!admin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Action réservée aux administrateurs");
        }
    }
}
