package com.saferoute.user_service.dto;

import com.saferoute.user_service.model.Role;
import jakarta.validation.constraints.NotNull;

/**
 * Corps de PUT /api/users/{id}/role, par exemple {"role":"ADMIN"}.
 */
public record RoleRequest(@NotNull Role role) {
}
