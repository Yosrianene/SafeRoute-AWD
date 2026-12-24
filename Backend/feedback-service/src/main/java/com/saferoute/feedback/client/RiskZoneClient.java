package com.saferoute.feedback.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "riskzone-service", contextId = "riskZoneClient", fallbackFactory = RiskZoneClientFallback.class)
public interface RiskZoneClient {

    @GetMapping("/api/risk-zones/{id}")
    ZoneRef get(@PathVariable("id") String id);
}
