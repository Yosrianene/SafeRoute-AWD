package com.example.incident_service.repository;

import com.example.incident_service.model.Incident;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface IncidentRepository extends JpaRepository<Incident, Long> {

    @Query(value = """
        SELECT * FROM incident
        WHERE status IN (:statuts)
          AND (6371 * acos(LEAST(1.0,
              cos(radians(:lat)) * cos(radians(latitude)) * cos(radians(longitude) - radians(:lng))
            + sin(radians(:lat)) * sin(radians(latitude))))) <= :radius
        """, nativeQuery = true)
    List<Incident> findNearby(@Param("lat") double lat,
                              @Param("lng") double lng,
                              @Param("radius") double radiusKm,
                              @Param("statuts") List<String> statuts);
}