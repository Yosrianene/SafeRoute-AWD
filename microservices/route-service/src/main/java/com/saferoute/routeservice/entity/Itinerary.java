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
 * R2DBC entity representing an itinerary (route) stored in the {@code itineraries} table.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table("itineraries")
public class Itinerary {

    @Id
    private Long id;

    @Column("user_id")
    private String userId;

    @Column("name")
    private String name;

    @Column("start_location")
    private String startLocation;

    @Column("end_location")
    private String endLocation;

    @Column("start_lat")
    private Double startLat;

    @Column("start_lng")
    private Double startLng;

    @Column("end_lat")
    private Double endLat;

    @Column("end_lng")
    private Double endLng;

    /** Distance in kilometres. */
    @Column("distance")
    private Double distance;

    /** Estimated travel duration in minutes. */
    @Column("duration")
    private Integer duration;

    @Column("created_at")
    private LocalDateTime createdAt;

    @Column("updated_at")
    private LocalDateTime updatedAt;
}
