package com.saferoute.notificationservice.dto;

import com.saferoute.notificationservice.document.NotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponse {

    private String id;
    private String userId;      // JWT subject (Keycloak UUID)
    private NotificationType type;
    private String title;
    private String message;
    private boolean lu;
    private String status;
    private String priority;
    private Long referenceId;
    private String referenceType;
    private String eventId;
    private String metadata;
    private Boolean sentViaEmail;
    private Instant emailSentAt;
    private Instant date;
    private Instant createdAt;
    private Instant readAt;
}
