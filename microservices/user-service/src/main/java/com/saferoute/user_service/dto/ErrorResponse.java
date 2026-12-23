package com.saferoute.user_service.dto;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

/**
 * Corps JSON des erreurs : { "status": 403, "message": "..." }.
 * @JsonPropertyOrder garantit que "status" reste en premier.
 */
@JsonPropertyOrder({"status", "message"})
public record ErrorResponse(int status, String message) {
}
