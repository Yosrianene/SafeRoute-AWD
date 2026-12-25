package com.saferoute.feedback.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "incident-service", contextId = "incidentClient", fallbackFactory = IncidentClientFallback.class)
public interface IncidentClient {

    @GetMapping("/api/incidents/{id}")
    IncidentRef get(@PathVariable("id") Long id);
}
