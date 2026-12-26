package com.saferoute.riskzoneservice.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexType;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * One risk zone = a circle on the map (center + radius) with a score.
 * Stored in MongoDB collection "risk_zones".
 *
 * WARNING (classic trap): GeoJSON stores coordinates as [longitude, latitude] (x, y),
 * NOT [lat, lng]. So: new GeoJsonPoint(lng, lat)  -> center.getX() = lng, center.getY() = lat.
 */
@Document(collection = "risk_zones")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RiskZone {

    /** "zone-<row>-<col>" of the grid cell: always the same id for the same place. */
    @Id
    private String id;

    /** 2dsphere index = MongoDB can search "near this point" on a sphere (the Earth). */
    @GeoSpatialIndexed(type = GeoSpatialIndexType.GEO_2DSPHERE)
    private GeoJsonPoint center;

    private double radiusMeters;

    /** 0..100 */
    private int riskScore;

    private int incidentCount;

    private RiskLevel level;

    private LocalDateTime lastUpdated;
}
