package com.saferoute.notificationservice.document;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/**
 * Document MongoDB Notification (MS7 — DB7 MongoDB).
 * Conforme au cahier des charges : Notification (userId, message, type, lu, date).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "notifications")
public class Notification {

    @Id
    private String id;

    @Indexed
    private String userId;

    private NotificationType type;

    private String title;

    private String message;

    /** Indique si la notification a été lue (false par défaut). */
    @Builder.Default
    private boolean lu = false;

    /** UNREAD | READ | ARCHIVED (synchronisé avec lu pour le frontend). */
    @Builder.Default
    private String status = "UNREAD";

    /** LOW | NORMAL | HIGH | CRITICAL */
    @Builder.Default
    private String priority = "NORMAL";

    private Long referenceId;

    private String referenceType;

    /** Identifiant d'événement RabbitMQ pour l'idempotence. */
    @Indexed
    private String eventId;

    private String metadata;

    @Builder.Default
    private Boolean sentViaEmail = false;

    private Instant emailSentAt;

    @Builder.Default
    private Instant date = Instant.now();

    private Instant readAt;
}
