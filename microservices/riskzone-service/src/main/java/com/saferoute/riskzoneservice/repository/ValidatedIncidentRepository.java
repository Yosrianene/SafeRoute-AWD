package com.saferoute.riskzoneservice.repository;

import com.saferoute.riskzoneservice.entity.ValidatedIncident;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ValidatedIncidentRepository extends MongoRepository<ValidatedIncident, String> {
    void deleteBySource(String source);
}
