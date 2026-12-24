package com.saferoute.feedback.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "route-service", contextId = "routeClient", fallbackFactory = RouteClientFallback.class)
public interface RouteClient {

    @GetMapping("/api/routes/{id}")
    RouteRef get(@PathVariable("id") Long id);
}
