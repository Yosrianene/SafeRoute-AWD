package com.saferoute.notificationservice.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI safeRouteOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("SafeRoute — Notification Service API (MS7)")
                        .description("MS7 — Notifications SOS, incidents à proximité, zones à risque, " +
                                     "abonnements par zone et historique. JWT Keycloak obligatoire.")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("SafeRoute Team")
                                .email("support@saferoute.com"))
                        .license(new License().name("MIT")))
                .addSecurityItem(new SecurityRequirement().addList("bearerAuth"))
                .components(new Components()
                        .addSecuritySchemes("bearerAuth",
                                new SecurityScheme()
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")
                                        .description("Token JWT émis par Keycloak (realm: saferoute)")));
    }

    @Bean
    public GroupedOpenApi notificationApi() {
        return GroupedOpenApi.builder()
                .group("notification-service")
                .pathsToMatch("/notifications/**", "/subscriptions/**")
                .build();
    }
}
