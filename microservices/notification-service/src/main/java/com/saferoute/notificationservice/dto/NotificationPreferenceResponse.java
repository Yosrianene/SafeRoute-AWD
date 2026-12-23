package com.saferoute.notificationservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationPreferenceResponse {

    private String id;
    private Long userId;

    // ── Channels ──────────────────────────────────────────────
    private Boolean emailEnabled;
    private Boolean pushEnabled;
    private Boolean inAppEnabled;

    // ── Per-type toggles ─────────────────────────────────────
    private Boolean routeDeviationEnabled;
    private Boolean incidentNearbyEnabled;
    private Boolean alertCreatedEnabled;
    private Boolean routeCompletedEnabled;
    private Boolean systemEnabled;

    // ── Quiet Hours ───────────────────────────────────────────
    private String quietHoursStart;
    private String quietHoursEnd;
    private Boolean quietHoursEnabled;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
