package com.saferoute.user_service.dto;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

/**
 * Corps JSON des erreurs : { "status": 403, "message": "..." }.
 * Jackson 3 trie les champs par ordre alphabétique par défaut : @JsonPropertyOrder garde "status" en premier.
 */
@JsonPropertyOrder({"status", "message"})
public record ErrorResponse(int status, String message) {
}
