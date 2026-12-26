package com.saferoute.riskzoneservice.repository;

import com.saferoute.riskzoneservice.entity.OutboxEvent;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface OutboxEventRepository extends MongoRepository<OutboxEvent, String> {
    /** MongoDB ids grow with time: oldest event first. */
    List<OutboxEvent> findTop100ByOrderByIdAsc();
}
