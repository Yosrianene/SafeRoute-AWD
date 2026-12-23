package com.saferoute.notificationservice.mapper;

import com.saferoute.notificationservice.document.Subscription;
import com.saferoute.notificationservice.dto.SubscriptionResponse;
import org.springframework.stereotype.Component;

@Component
public class SubscriptionMapper {

    public SubscriptionResponse toResponse(Subscription s) {
        return SubscriptionResponse.builder()
                .id(s.getId())
                .userId(s.getUserId())
                .zone(s.getZone())
                .createdAt(s.getCreatedAt())
                .build();
    }
}
