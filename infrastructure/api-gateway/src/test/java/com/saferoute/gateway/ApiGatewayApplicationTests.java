package com.saferoute.gateway;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.AutoConfigureWebTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.loadbalancer.core.RandomLoadBalancer;
import org.springframework.cloud.loadbalancer.core.ReactorLoadBalancer;
import org.springframework.cloud.loadbalancer.core.RoundRobinLoadBalancer;
import org.springframework.cloud.loadbalancer.support.LoadBalancerClientFactory;
import org.springframework.test.web.reactive.server.WebTestClient;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
                "eureka.client.enabled=false",
                "saferoute.security.enabled=false"
        }
)
@AutoConfigureWebTestClient
class ApiGatewayApplicationTests {

    @Autowired
    private LoadBalancerClientFactory loadBalancerClientFactory;

    @Autowired
    private WebTestClient webTestClient;

    @Test
    void contextLoads() {
    }

    @Test
    void loadBalancer_usesRandomForSosServiceAndRoundRobinByDefaultForOthers() {
        ReactorLoadBalancer<ServiceInstance> sosLoadBalancer =
                loadBalancerClientFactory.getInstance("sos-service", ReactorLoadBalancer.class);
        ReactorLoadBalancer<ServiceInstance> otherLoadBalancer =
                loadBalancerClientFactory.getInstance("other-service", ReactorLoadBalancer.class);

        assertThat(sosLoadBalancer).isInstanceOf(RandomLoadBalancer.class);
        assertThat(otherLoadBalancer).isInstanceOf(RoundRobinLoadBalancer.class);
    }

    @Test
    void fallbackEndpoints_returnDegraded503Json() {
        webTestClient.get().uri("/fallback/sos")
                .exchange()
                .expectStatus().isEqualTo(503)
                .expectBody()
                .jsonPath("$.service").isEqualTo("sos-service")
                .jsonPath("$.degraded").isEqualTo(true)
                .jsonPath("$.status").isEqualTo(503);

        webTestClient.post().uri("/fallback/emergency")
                .exchange()
                .expectStatus().isEqualTo(503)
                .expectBody()
                .jsonPath("$.degraded").isEqualTo(true);
    }

    @Test
    void swaggerUnifiedPortalConfig_exposesSosServiceOpenApiUrl() {
        webTestClient.get().uri("/v3/api-docs/swagger-config")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.urls[0].url").isEqualTo("/sos-service/v3/api-docs");
    }

    @Test
    void actuatorHealth_isUp() {
        webTestClient.get().uri("/actuator/health")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.status").isEqualTo("UP");
    }
}
