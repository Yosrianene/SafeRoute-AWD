package com.saferoute.notificationservice.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.repository.config.EnableReactiveMongoRepositories;

/**
 * Configuration MongoDB Reactive pour MS7 (DB7 MongoDB dédiée).
 */
@Configuration
@EnableReactiveMongoRepositories(basePackages = "com.saferoute.notificationservice.repository")
public class MongoConfig {
}
