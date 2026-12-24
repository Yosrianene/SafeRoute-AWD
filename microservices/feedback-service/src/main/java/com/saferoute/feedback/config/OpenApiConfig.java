package com.saferoute.feedback.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.context.annotation.Configuration;

/** Serveur relatif : Swagger appelle le service lui-même (port propre) ou la Gateway, selon où la doc est ouverte. */
@Configuration
@OpenAPIDefinition(
        info = @Info(title = "MS6 – Feedback Service", version = "1.0"),
        servers = @Server(url = "/", description = "Serveur courant (service en direct ou API Gateway)"),
        security = @SecurityRequirement(name = "bearer"))
@SecurityScheme(name = "bearer", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class OpenApiConfig {
}
