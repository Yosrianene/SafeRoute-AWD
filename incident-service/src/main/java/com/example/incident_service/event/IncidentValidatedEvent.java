package com.example.incident_service.event;

public record IncidentValidatedEvent(
        Long incidentId,
        String type,
        Double latitude,
        Double longitude,
        Integer gravite,
        String date) { }