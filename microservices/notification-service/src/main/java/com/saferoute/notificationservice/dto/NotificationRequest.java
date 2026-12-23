package com.saferoute.notificationservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationRequest {

    // userId is now derived from JWT in controllers.
    // This field is kept ONLY for the internal /notifications/internal endpoint
    // used by other microservices (not exposed via gateway to end users).
    private String userId;

    /**
     * Type: INCIDENT_NEARBY | SOS_ALERT | RISK_ZONE | STATUS_UPDATE |
     *       ROUTE_DEVIATION | ALERT_CREATED | ROUTE_COMPLETED | SYSTEM
     */
    @NotBlank(message = "type est obligatoire")
    private String type;

    @NotBlank(message = "title est obligatoire")
    @Size(max = 255)
    private String title;

    @NotBlank(message = "message est obligatoire")
    private String message;

    /** LOW | NORMAL | HIGH | CRITICAL (default: NORMAL) */
    @Builder.Default
    private String priority = "NORMAL";

    private Long   referenceId;
    private String referenceType;
    private String metadata;
}
