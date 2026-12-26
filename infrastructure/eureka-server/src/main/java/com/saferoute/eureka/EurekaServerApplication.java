package com.saferoute.eureka;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.netflix.eureka.server.EnableEurekaServer;

/**
 * SafeRoute — Eureka Service Discovery Server
 * Projet autonome — port 8761
 * Tous les microservices (route-service, notification-service, etc.)
 * s'enregistrent ici automatiquement via spring-cloud-starter-netflix-eureka-client.
 */
@SpringBootApplication
@EnableEurekaServer
public class EurekaServerApplication {

    public static void main(String[] args) {
        SpringApplication.run(EurekaServerApplication.class, args);
    }
}
