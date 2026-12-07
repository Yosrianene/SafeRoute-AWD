package com.saferoute.gateway.config;

import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.loadbalancer.core.RandomLoadBalancer;
import org.springframework.cloud.loadbalancer.core.ReactorLoadBalancer;
import org.springframework.cloud.loadbalancer.core.ServiceInstanceListSupplier;
import org.springframework.cloud.loadbalancer.support.LoadBalancerClientFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;

/**
 * Configuration LoadBalancer dédiée uniquement au microservice "sos-service" (Atelier 6 — Partie 3, Question 3).
 *
 * IMPORTANT : Cette classe n'est volontairement PAS annotée avec @Configuration afin d'éviter que Spring
 * ne l'applique globalement à tous les microservices. Elle est enregistrée uniquement pour "sos-service"
 * via @LoadBalancerClient dans {@link LoadBalancerClientsConfig}.
 * Les autres microservices conservent la stratégie par défaut de Spring Cloud LoadBalancer (RoundRobinLoadBalancer).
 */
public class SosServiceLoadBalancerConfig {

    @Bean
    public ReactorLoadBalancer<ServiceInstance> randomLoadBalancer(
            Environment environment,
            LoadBalancerClientFactory loadBalancerClientFactory) {
        String serviceId = environment.getProperty(LoadBalancerClientFactory.PROPERTY_NAME);
        return new RandomLoadBalancer(
                loadBalancerClientFactory.getLazyProvider(serviceId, ServiceInstanceListSupplier.class),
                serviceId
        );
    }
}
