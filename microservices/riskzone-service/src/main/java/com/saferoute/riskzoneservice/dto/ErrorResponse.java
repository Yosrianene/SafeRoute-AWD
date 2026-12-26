package com.saferoute.riskzoneservice.dto;

import java.time.LocalDateTime;

/** Same JSON shape for every error returned by MS5. */
public record ErrorResponse(int status, String error, String message, String path, LocalDateTime timestamp) {
}
