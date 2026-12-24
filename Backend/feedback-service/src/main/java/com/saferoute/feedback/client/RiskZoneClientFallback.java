package com.saferoute.feedback.client;

import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;

@Component
public class RiskZoneClientFallback implements FallbackFactory<RiskZoneClient> {

    @Override
    public RiskZoneClient create(Throwable cause) {
        return id -> { throw TargetErrors.from(cause); };
    }
}
