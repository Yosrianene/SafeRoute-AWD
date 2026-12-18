-- ============================================================
--  V1__init_route_service.sql
--  Initial schema for saferoute_routes database
-- ============================================================

-- ── itineraries ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS itineraries (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id        BIGINT         NOT NULL,
    name           VARCHAR(255)   NOT NULL,
    start_location VARCHAR(500)   NOT NULL,
    end_location   VARCHAR(500)   NOT NULL,
    start_lat      DOUBLE         NOT NULL,
    start_lng      DOUBLE         NOT NULL,
    end_lat        DOUBLE         NOT NULL,
    end_lng        DOUBLE         NOT NULL,
    distance       DOUBLE         NULL COMMENT 'Distance in km',
    duration       INT            NULL COMMENT 'Estimated duration in minutes',
    created_at     DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_itineraries_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── favorites ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS favorites (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT       NOT NULL,
    itinerary_id BIGINT       NOT NULL,
    name         VARCHAR(255) NULL,
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_favorites_user_id (user_id),
    INDEX idx_favorites_itinerary_id (itinerary_id),
    UNIQUE KEY uq_favorites_user_itinerary (user_id, itinerary_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── route_history ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS route_history (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id           BIGINT   NOT NULL,
    itinerary_id      BIGINT   NOT NULL,
    traveled_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    duration_minutes  INT      NULL COMMENT 'Actual travel duration in minutes',
    INDEX idx_route_history_user_id (user_id),
    INDEX idx_route_history_itinerary_id (itinerary_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── safe_routes ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS safe_routes (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    itinerary_id        BIGINT       NOT NULL UNIQUE,
    safety_score        INT          NOT NULL COMMENT 'Safety score 0-100',
    risk_level          VARCHAR(10)  NOT NULL COMMENT 'LOW | MEDIUM | HIGH',
    alternative_routes  TEXT         NULL COMMENT 'JSON array of alternative route descriptions',
    analyzed_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_safe_routes_itinerary_id (itinerary_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
