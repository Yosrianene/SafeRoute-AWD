package com.saferoute.notificationservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationStatsResponse {

    private String userId;
    private long totalNotifications;
    private long unreadCount;
    private long readCount;
    private long archivedCount;
    private long routeDeviationCount;
    private long incidentNearbyCount;
    private long alertCreatedCount;
    private long routeCompletedCount;
    private long systemCount;
}
