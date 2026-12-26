package com.saferoute.notificationservice.document;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "notification_preferences")
public class NotificationPreference {

    @Id
    private String id;

    @Indexed(unique = true)
    private Long userId;

    @Builder.Default
    private Boolean emailEnabled = true;

    @Builder.Default
    private Boolean pushEnabled = true;

    @Builder.Default
    private Boolean inAppEnabled = true;

    @Builder.Default
    private Boolean routeDeviationEnabled = true;

    @Builder.Default
    private Boolean incidentNearbyEnabled = true;

    @Builder.Default
    private Boolean alertCreatedEnabled = true;

    @Builder.Default
    private Boolean routeCompletedEnabled = false;

    @Builder.Default
    private Boolean systemEnabled = true;

    @Builder.Default
    private String quietHoursStart = "22:00";

    @Builder.Default
    private String quietHoursEnd = "07:00";

    @Builder.Default
    private Boolean quietHoursEnabled = false;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
