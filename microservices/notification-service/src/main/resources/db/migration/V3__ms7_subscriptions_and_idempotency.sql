-- ============================================================
--  V3 — MS7 Subscriptions, Keycloak sub user_id, Idempotency
-- ============================================================
ALTER TABLE notifications
    MODIFY COLUMN user_id VARCHAR(100) NOT NULL,
    ADD COLUMN IF NOT EXISTS event_id VARCHAR(100) NULL AFTER reference_type,
    ADD UNIQUE INDEX IF NOT EXISTS uq_notif_event_user (event_id, user_id);

CREATE TABLE IF NOT EXISTS subscriptions (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id    VARCHAR(100) NOT NULL,
    zone       VARCHAR(150) NOT NULL,
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE INDEX uq_sub_user_zone (user_id, zone),
    INDEX idx_sub_user_id (user_id),
    INDEX idx_sub_zone (zone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
