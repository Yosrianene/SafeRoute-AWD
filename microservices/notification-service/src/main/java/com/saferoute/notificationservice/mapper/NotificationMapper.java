package com.saferoute.notificationservice.mapper;

import com.saferoute.notificationservice.document.Notification;
import com.saferoute.notificationservice.document.NotificationType;
import com.saferoute.notificationservice.dto.NotificationRequest;
import com.saferoute.notificationservice.dto.NotificationResponse;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class NotificationMapper {

    public Notification toEntity(NotificationRequest request, String userId) {
        NotificationType parsedType;
        try {
            parsedType = NotificationType.valueOf(request.getType().toUpperCase());
        } catch (IllegalArgumentException e) {
            parsedType = NotificationType.SYSTEM;
        }

        return Notification.builder()
                .userId(userId)
                .type(parsedType)
                .title(request.getTitle())
                .message(request.getMessage())
                .priority(request.getPriority() != null ? request.getPriority() : "NORMAL")
                .lu(false)
                .status("UNREAD")
                .referenceId(request.getReferenceId())
                .referenceType(request.getReferenceType())
                .metadata(request.getMetadata())
                .sentViaEmail(false)
                .date(Instant.now())
                .build();
    }

    public NotificationResponse toResponse(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId())
                .userId(n.getUserId())
                .type(n.getType())
                .title(n.getTitle())
                .message(n.getMessage())
                .lu(n.isLu())
                .status(n.getStatus())
                .priority(n.getPriority())
                .referenceId(n.getReferenceId())
                .referenceType(n.getReferenceType())
                .eventId(n.getEventId())
                .metadata(n.getMetadata())
                .sentViaEmail(n.getSentViaEmail())
                .emailSentAt(n.getEmailSentAt())
                .date(n.getDate())
                .createdAt(n.getDate())
                .readAt(n.getReadAt())
                .build();
    }
}
