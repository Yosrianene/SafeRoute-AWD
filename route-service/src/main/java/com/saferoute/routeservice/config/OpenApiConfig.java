package com.saferoute.routeservice.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springdoc.core.GroupedOpenApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    // ── MS3 : Route Service (Local) ──────────────────────────────────────────
    @Bean
    public GroupedOpenApi routeServiceApi() {
        return GroupedOpenApi.builder()
                .group("route-service")
                .displayName("MS3 - Route Service (Itinéraires, Favoris, Historique, Sécurité)")
                .pathsToMatch("/api/routes/**")
                .build();
    }

    // ── Global OpenAPI Info ───────────────────────────────────────────────────
    @Bean
    public OpenAPI safeRouteOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("SafeRoute – MS3 Route Service")
                        .description("Microservice autonome MS3 Route Service (Yosri) : " +
                                "itinéraires, favoris, historique, analyse de sécurité et enregistrement Eureka.")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("Yosri - SafeRoute Team")
                                .email("yosri@saferoute.com")));
    }
}
