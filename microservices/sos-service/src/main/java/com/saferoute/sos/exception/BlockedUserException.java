package com.saferoute.sos.exception;

/**
 * Exception levée lorsqu'un utilisateur bloqué dans MS1 (user-service, via RabbitMQ user.blocked)
 * tente d'effectuer une action protégée dans MS4 (sos-service).
 */
public class BlockedUserException extends RuntimeException {

    public BlockedUserException(String message) {
        super(message);
    }
}
