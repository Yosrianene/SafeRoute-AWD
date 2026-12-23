-- ============================================================
--  V1 — Table notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT          NOT NULL,
    type            VARCHAR(50)     NOT NULL
                        COMMENT 'ROUTE_DEVIATION | INCIDENT_NEARBY | ALERT_CREATED | ROUTE_COMPLETED | SYSTEM',
    title           VARCHAR(255)    NOT NULL,
    message         TEXT            NOT NULL,
    status          VARCHAR(20)     NOT NULL DEFAULT 'UNREAD'
                        COMMENT 'UNREAD | READ | ARCHIVED',
    priority        VARCHAR(20)     NOT NULL DEFAULT 'NORMAL'
                        COMMENT 'LOW | NORMAL | HIGH | CRITICAL',
    reference_id    BIGINT          NULL
                        COMMENT 'ID of related entity (itinerary, incident, alert…)',
    reference_type  VARCHAR(100)    NULL
                        COMMENT 'Class/type of referenced entity',
    metadata        JSON            NULL
                        COMMENT 'Extra data: lat/lng, severity, etc.',
    sent_via_email  BOOLEAN         NOT NULL DEFAULT FALSE,
    email_sent_at   DATETIME        NULL,
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    read_at         DATETIME        NULL,

    INDEX idx_notif_user_id     (user_id),
    INDEX idx_notif_status      (status),
    INDEX idx_notif_type        (type),
    INDEX idx_notif_created     (created_at),
    INDEX idx_notif_user_status (user_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
