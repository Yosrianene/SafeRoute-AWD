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
 * R2DBC entity representing a historical travel record, stored in the {@code route_history} table.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table("route_history")
public class RouteHistory {

    @Id
    private Long id;

    @Column("user_id")
    private String userId;

    @Column("itinerary_id")
    private Long itineraryId;

    @Column("traveled_at")
    private LocalDateTime traveledAt;

    /** Actual travel duration in minutes. */
    @Column("duration_minutes")
    private Integer durationMinutes;
}
