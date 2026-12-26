package com.saferoute.riskzoneservice.exception;

import com.saferoute.riskzoneservice.dto.ErrorResponse;
import javax.servlet.http.HttpServletRequest;
import javax.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

/** Turns Java exceptions into clean JSON errors with the right HTTP status. */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    ResponseEntity<ErrorResponse> notFound(ResourceNotFoundException e, HttpServletRequest req) {
        return build(HttpStatus.NOT_FOUND, e.getMessage(), req);
    }

    /** lat > 90, lng missing, level=XYZ ... -> 400 */
    @ExceptionHandler({ConstraintViolationException.class,
            MissingServletRequestParameterException.class, MethodArgumentTypeMismatchException.class,
            IllegalArgumentException.class})
    ResponseEntity<ErrorResponse> badRequest(Exception e, HttpServletRequest req) {
        String message = e.getMessage();
        if (e instanceof ConstraintViolationException v) {
            message = v.getConstraintViolations().stream()
                    .map(c -> c.getMessage()).collect(Collectors.joining("; "));
        } else if (e instanceof MethodArgumentTypeMismatchException m) {
            message = "Invalid value '" + m.getValue() + "' for parameter '" + m.getName() + "'";
        }
        return build(HttpStatus.BAD_REQUEST, message, req);
    }

    /**
     * IMPORTANT: @PreAuthorize throws AccessDeniedException INSIDE the controller call, so it lands here.
     * Without this handler, the generic handler below would turn a 403 into a 500.
     */
    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ErrorResponse> forbidden(AccessDeniedException e, HttpServletRequest req) {
        return build(HttpStatus.FORBIDDEN, "Access denied: ADMIN role required", req);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ErrorResponse> other(Exception e, HttpServletRequest req) {
        log.error("Unexpected error on {}", req.getRequestURI(), e);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "Internal error", req);
    }

    private ResponseEntity<ErrorResponse> build(HttpStatus status, String message, HttpServletRequest req) {
        return ResponseEntity.status(status).body(new ErrorResponse(
                status.value(), status.getReasonPhrase(), message, req.getRequestURI(), LocalDateTime.now()));
    }
}
