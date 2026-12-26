package com.saferoute.sos.dto;

import com.saferoute.sos.entity.SosAlert;

import java.time.LocalDateTime;
import java.util.List;

public class AdminUserOverviewDto {

    private Long userId;
    private long totalAlerts;
    private long activeAlerts;
    private long resolvedAlerts;
    private long cancelledAlerts;
    private long contactsCount;
    private LocalDateTime lastAlertDate;
    private List<SosAlert> alerts;

    public AdminUserOverviewDto() {
    }

    public AdminUserOverviewDto(
            Long userId,
            long totalAlerts,
            long activeAlerts,
            long resolvedAlerts,
            long cancelledAlerts,
            long contactsCount,
            LocalDateTime lastAlertDate,
            List<SosAlert> alerts) {
        this.userId = userId;
        this.totalAlerts = totalAlerts;
        this.activeAlerts = activeAlerts;
        this.resolvedAlerts = resolvedAlerts;
        this.cancelledAlerts = cancelledAlerts;
        this.contactsCount = contactsCount;
        this.lastAlertDate = lastAlertDate;
        this.alerts = alerts;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public long getTotalAlerts() {
        return totalAlerts;
    }

    public void setTotalAlerts(long totalAlerts) {
        this.totalAlerts = totalAlerts;
    }

    public long getActiveAlerts() {
        return activeAlerts;
    }

    public void setActiveAlerts(long activeAlerts) {
        this.activeAlerts = activeAlerts;
    }

    public long getResolvedAlerts() {
        return resolvedAlerts;
    }

    public void setResolvedAlerts(long resolvedAlerts) {
        this.resolvedAlerts = resolvedAlerts;
    }

    public long getCancelledAlerts() {
        return cancelledAlerts;
    }

    public void setCancelledAlerts(long cancelledAlerts) {
        this.cancelledAlerts = cancelledAlerts;
    }

    public long getContactsCount() {
        return contactsCount;
    }

    public void setContactsCount(long contactsCount) {
        this.contactsCount = contactsCount;
    }

    public LocalDateTime getLastAlertDate() {
        return lastAlertDate;
    }

    public void setLastAlertDate(LocalDateTime lastAlertDate) {
        this.lastAlertDate = lastAlertDate;
    }

    public List<SosAlert> getAlerts() {
        return alerts;
    }

    public void setAlerts(List<SosAlert> alerts) {
        this.alerts = alerts;
    }
}
