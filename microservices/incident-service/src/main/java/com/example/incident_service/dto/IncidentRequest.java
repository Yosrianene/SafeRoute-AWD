package com.example.incident_service.dto;

import com.example.incident_service.model.IncidentType;
import javax.validation.constraints.DecimalMax;
import javax.validation.constraints.DecimalMin;
import javax.validation.constraints.Max;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;

public record IncidentRequest(
        @NotNull IncidentType type,
        @Size(max = 255) String description,
        @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
        @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
        @Min(1) @Max(5) Integer gravite,
        // TODO (séance Keycloak) : lire l'utilisateur dans le JWT
        @Size(max = 255) String userId) { }
