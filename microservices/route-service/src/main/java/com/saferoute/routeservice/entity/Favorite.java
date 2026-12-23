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
 * R2DBC entity representing a user's favorite itinerary, stored in the {@code favorites} table.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table("favorites")
public class Favorite {

    @Id
    private Long id;

    @Column("user_id")
    private String userId;

    @Column("itinerary_id")
    private Long itineraryId;

    /** Optional display name for this favorite. */
    @Column("name")
    private String name;

    @Column("created_at")
    private LocalDateTime createdAt;
}
