package com.saferoute.feedback.client;

import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;

@Component
public class RouteClientFallback implements FallbackFactory<RouteClient> {

    @Override
    public RouteClient create(Throwable cause) {
        return id -> { throw TargetErrors.from(cause); };
    }
}
