package com.saferoute.routeservice.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.time.LocalDateTime;

/**
 * R2DBC entity representing a safety analysis result, stored in the {@code safe_routes} table.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table("safe_routes")
public class SafeRoute {

    @Id
    private Long id;

    @Column("itinerary_id")
    private Long itineraryId;

    /** Safety score from 0 (very dangerous) to 100 (very safe). */
    @Column("safety_score")
    private Integer safetyScore;

    /** Risk level: LOW, MEDIUM, or HIGH. Stored as VARCHAR in the DB. */
    @Column("risk_level")
    private String riskLevel;

    /**
     * JSON array string of alternative route descriptions.
     * Example: {@code ["Take Route A via Highway 1", "Take Route B via City Center"]}
     */
    @Column("alternative_routes")
    private String alternativeRoutes;

    @Column("analyzed_at")
    private LocalDateTime analyzedAt;
}
