package com.saferoute.riskzoneservice.repository;

import com.saferoute.riskzoneservice.entity.RiskLevel;
import com.saferoute.riskzoneservice.entity.RiskZone;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface RiskZoneRepository extends MongoRepository<RiskZone, String> {

    /** Spring Data writes the query from the method name: { level: ? } */
    List<RiskZone> findByLevelOrderByRiskScoreDesc(RiskLevel level);

    List<RiskZone> findAllByOrderByRiskScoreDesc();
}
