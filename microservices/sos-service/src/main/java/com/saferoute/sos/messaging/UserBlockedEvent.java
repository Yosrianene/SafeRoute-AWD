package com.saferoute.sos.messaging;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.io.Serializable;

/**
 * Événement asynchrone publié par MS1 (user-service) sur "saferoute.exchange"
 * avec la routing key "user.blocked" lorsqu'un administrateur bloque un utilisateur.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class UserBlockedEvent implements Serializable {

    private String keycloakId;
    private String message;

    public UserBlockedEvent() {
    }

    public UserBlockedEvent(String keycloakId, String message) {
        this.keycloakId = keycloakId;
        this.message = message;
    }

    public String getKeycloakId() {
        return keycloakId;
    }

    public void setKeycloakId(String keycloakId) {
        this.keycloakId = keycloakId;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
