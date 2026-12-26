package com.saferoute.riskzoneservice.client;

import com.saferoute.riskzoneservice.dto.Ms2IncidentDto;
import java.util.List;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

/**
 * Synchronous backup channel: asks MS2 for its incidents, forwarding the admin's JWT.
 * If MS2 is down or not registered -> warning and Optional.empty(), never a crash.
 */
@Slf4j
@Component
public class IncidentServiceClient {

    private final RestTemplate http;

    public IncidentServiceClient(RestTemplate restTemplate) {
        this.http = restTemplate;
    }

    public Optional<List<Ms2IncidentDto>> fetchValidatedIncidents(String bearerToken) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(bearerToken);
        try {
            List<Ms2IncidentDto> all = http.exchange("http://incident-service/api/incidents", HttpMethod.GET,
                    new HttpEntity<>(headers), new ParameterizedTypeReference<List<Ms2IncidentDto>>() { }).getBody();
            if (all == null) {
                return Optional.empty();
            }
            List<Ms2IncidentDto> validated = all.stream()
                    .filter(i -> "VALIDE".equalsIgnoreCase(i.status()))
                    .toList();
            log.info("MS2 sync: {} incidents received, {} are VALIDE", all.size(), validated.size());
            return Optional.of(validated);
        } catch (RuntimeException e) {
            log.warn("MS2 (incident-service) unreachable, using the local copy only: {}", e.getMessage());
            return Optional.empty();
        }
    }
}
