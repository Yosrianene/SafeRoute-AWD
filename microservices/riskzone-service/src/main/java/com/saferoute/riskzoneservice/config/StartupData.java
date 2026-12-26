package com.saferoute.riskzoneservice.config;

import com.saferoute.riskzoneservice.repository.ValidatedIncidentRepository;
import com.saferoute.riskzoneservice.service.RiskZoneService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * At startup, recomputes the zones (incidents got older since the last run).
 * Also removes the fake incidents that older versions of MS5 could load for a demo:
 * only the real incidents of MS2 count.
 */
@Component
public class StartupData implements CommandLineRunner {

    private final ValidatedIncidentRepository incidentRepository;
    private final RiskZoneService service;

    public StartupData(ValidatedIncidentRepository incidentRepository, RiskZoneService service) {
        this.incidentRepository = incidentRepository;
        this.service = service;
    }

    @Override
    public void run(String... args) {
        incidentRepository.deleteBySource("DEMO_SEED");
        service.recomputeFromLocal();
    }
}
