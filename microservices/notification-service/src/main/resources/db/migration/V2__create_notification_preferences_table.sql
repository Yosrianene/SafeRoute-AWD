-- ============================================================
--  V2 — Table notification_preferences
-- ============================================================
CREATE TABLE IF NOT EXISTS notification_preferences (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id                 BIGINT      NOT NULL UNIQUE,

    -- Channel toggles
    email_enabled           BOOLEAN     NOT NULL DEFAULT TRUE,
    push_enabled            BOOLEAN     NOT NULL DEFAULT TRUE,
    in_app_enabled          BOOLEAN     NOT NULL DEFAULT TRUE,

    -- Per-type toggles
    route_deviation_enabled BOOLEAN     NOT NULL DEFAULT TRUE,
    incident_nearby_enabled BOOLEAN     NOT NULL DEFAULT TRUE,
    alert_created_enabled   BOOLEAN     NOT NULL DEFAULT TRUE,
    route_completed_enabled BOOLEAN     NOT NULL DEFAULT FALSE,
    system_enabled          BOOLEAN     NOT NULL DEFAULT TRUE,

    -- Quiet hours (HH:MM 24h)
    quiet_hours_start       VARCHAR(5)  NULL     DEFAULT '22:00',
    quiet_hours_end         VARCHAR(5)  NULL     DEFAULT '07:00',
    quiet_hours_enabled     BOOLEAN     NOT NULL DEFAULT FALSE,

    created_at              DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_pref_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
