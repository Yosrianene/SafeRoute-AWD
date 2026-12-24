package com.saferoute.user_service.event;

public record UserBlockedEvent(String keycloakId, String message) {
}
