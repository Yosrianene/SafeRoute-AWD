package com.saferoute.riskzoneservice.exception;

/** Thrown when something asked by id does not exist -> HTTP 404. */
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}
