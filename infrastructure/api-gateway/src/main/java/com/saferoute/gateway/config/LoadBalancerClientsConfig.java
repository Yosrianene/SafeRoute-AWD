package com.saferoute.gateway.config;

import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClient;
import org.springframework.context.annotation.Configuration;

/**
 * Enregistre la stratégie de load balancing Random uniquement pour le microservice "sos-service"
 * (Atelier 6 — Partie 3, Question 3).
 */
@Configuration
@LoadBalancerClient(name = "sos-service", configuration = SosServiceLoadBalancerConfig.class)
public class LoadBalancerClientsConfig {
}
