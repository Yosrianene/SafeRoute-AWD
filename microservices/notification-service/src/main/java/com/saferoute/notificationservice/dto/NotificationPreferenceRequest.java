package com.saferoute.notificationservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationPreferenceRequest {

    // ── Channels ──────────────────────────────────────────────
    @Builder.Default
    private Boolean emailEnabled = true;

    @Builder.Default
    private Boolean pushEnabled = true;

    @Builder.Default
    private Boolean inAppEnabled = true;

    // ── Per-type toggles ─────────────────────────────────────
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

    // ── Quiet Hours ───────────────────────────────────────────
    @Builder.Default
    private String quietHoursStart = "22:00";

    @Builder.Default
    private String quietHoursEnd = "07:00";

    @Builder.Default
    private Boolean quietHoursEnabled = false;
}
