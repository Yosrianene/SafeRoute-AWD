package com.saferoute.feedback.client;

import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;

@Component
public class IncidentClientFallback implements FallbackFactory<IncidentClient> {

    @Override
    public IncidentClient create(Throwable cause) {
        return id -> { throw TargetErrors.from(cause); };
    }
}
