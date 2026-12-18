package com.saferoute.routeservice.util;

/**
 * Resolves the identifier of the calling user.
 * <p>Accepts the {@value #HEADER} request header or a {@code userId} query parameter.
 */
public final class CurrentUser {

    public static final String HEADER = "X-User-Id";

    private CurrentUser() {
    }

    public static Long resolve(String headerValue, Long fallbackParam) {
        if (headerValue != null && !headerValue.isBlank()) {
            try {
                return Long.valueOf(headerValue.trim());
            } catch (NumberFormatException e) {
                throw new IllegalArgumentException("Header " + HEADER + " must be a number");
            }
        }
        if (fallbackParam != null) {
            return fallbackParam;
        }
        throw new IllegalArgumentException(
                "User not identified: send the " + HEADER + " header (or a userId parameter)");
    }
}
