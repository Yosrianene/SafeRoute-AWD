package com.saferoute.riskzoneservice.entity;

/** FAIBLE (green) < 34 <= MOYEN (orange) < 67 <= ELEVE (red). Thresholds are in application.yml. */
public enum RiskLevel {
    FAIBLE, MOYEN, ELEVE
}
