package com.saferoute.notificationservice.document;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/**
 * Document MongoDB Subscription (MS7 — DB7 MongoDB).
 * Conforme au cahier des charges : Subscription (userId, zone).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "subscriptions")
public class Subscription {

    @Id
    private String id;

    @Indexed
    private String userId;

    @Indexed
    private String zone;

    @Builder.Default
    private Instant createdAt = Instant.now();
}
