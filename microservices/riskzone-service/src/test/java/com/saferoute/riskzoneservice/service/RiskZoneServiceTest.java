package com.saferoute.riskzoneservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyIterable;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.saferoute.riskzoneservice.client.IncidentServiceClient;
import com.saferoute.riskzoneservice.config.RiskProperties;
import com.saferoute.riskzoneservice.dto.IncidentEvent;
import com.saferoute.riskzoneservice.dto.Ms2IncidentDto;
import com.saferoute.riskzoneservice.entity.OutboxEvent;
import com.saferoute.riskzoneservice.entity.RiskZone;
import com.saferoute.riskzoneservice.entity.ValidatedIncident;
import com.saferoute.riskzoneservice.repository.OutboxEventRepository;
import com.saferoute.riskzoneservice.repository.RiskZoneRepository;
import com.saferoute.riskzoneservice.repository.ValidatedIncidentRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.repository.MongoRepository;

/** Events published to the other services, without MongoDB nor RabbitMQ (in-memory repositories). */
class RiskZoneServiceTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-26T12:00:00Z"), ZoneOffset.UTC);
    private static final RiskProperties PROPS = new RiskProperties(
            0.0045, 100, 200, 20, 34, 67, 30, 90, 5000,
            new RiskProperties.Rabbit("saferoute.exchange", "riskzone.incidents.queue", "riskzone.incidents.dlq"));

    private final Map<String, ValidatedIncident> incidents = new LinkedHashMap<>();
    private final Map<String, RiskZone> zones = new LinkedHashMap<>();
    private final List<OutboxEvent> events = new ArrayList<>();
    private final IncidentServiceClient ms2 = mock(IncidentServiceClient.class);
    private RiskZoneService service;

    @BeforeEach
    void setUp() {
        ValidatedIncidentRepository incidentRepo = mock(ValidatedIncidentRepository.class);
        inMemory(incidentRepo, incidents, ValidatedIncident::getIncidentId);
        RiskZoneRepository zoneRepo = mock(RiskZoneRepository.class);
        inMemory(zoneRepo, zones, RiskZone::getId);
        OutboxEventRepository outbox = mock(OutboxEventRepository.class);
        when(outbox.saveAll(anyIterable())).thenAnswer(c -> {
            c.<Iterable<OutboxEvent>>getArgument(0).forEach(events::add);
            return List.of();
        });
        when(outbox.save(any())).thenAnswer(c -> {
            events.add(c.getArgument(0));
            return c.getArgument(0);
        });
        service = new RiskZoneService(zoneRepo, incidentRepo, outbox, new ObjectMapper(),
                mock(MongoTemplate.class), new RiskCalculator(PROPS, CLOCK), ms2, PROPS, CLOCK);
    }

    private static <T> void inMemory(MongoRepository<T, String> repo, Map<String, T> data, Function<T, String> id) {
        when(repo.findAll()).thenAnswer(c -> new ArrayList<>(data.values()));
        when(repo.save(any())).thenAnswer(c -> data.put(id.apply(c.getArgument(0)), c.getArgument(0)));
        when(repo.saveAll(anyIterable())).thenAnswer(c -> {
            c.<Iterable<T>>getArgument(0).forEach(t -> data.put(id.apply(t), t));
            return List.of();
        });
        doAnswer(c -> data.remove(c.<String>getArgument(0))).when(repo).deleteById(any());
        doAnswer(c -> {
            c.<Iterable<T>>getArgument(0).forEach(t -> data.remove(id.apply(t)));
            return null;
        }).when(repo).deleteAll(anyIterable());
    }

    private static IncidentEvent incident(String id, String gravite) {
        return new IncidentEvent(id, "ACCIDENT", 36.8085, 10.1400, gravite, "2026-12-25T10:00:00");
    }

    private List<OutboxEvent> zoneEvents() {
        return events.stream().filter(e -> e.getRoutingKey().startsWith("riskzone.")).toList();
    }

    private List<String> keys() {
        return zoneEvents().stream().map(OutboxEvent::getRoutingKey).toList();
    }

    @Test
    void validatedThenRevokedIncidentsPublishCreatedUpdatedRemoved() throws Exception {
        service.ingest(incident("1", "5"));     // 25 -> FAIBLE
        service.ingest(incident("2", "5"));     // 50 -> MOYEN
        service.revoke(incident("1", "5"));
        service.revoke(incident("2", "5"));

        assertThat(keys()).containsExactly(
                "riskzone.created", "riskzone.updated", "riskzone.updated", "riskzone.removed");
        assertThat(zones).isEmpty();

        JsonNode updated = new ObjectMapper().readTree(zoneEvents().get(1).getPayload());
        assertThat(updated.get("eventType").asText()).isEqualTo("riskzone.updated");
        assertThat(updated.get("riskScore").asInt()).isEqualTo(50);
        assertThat(updated.get("level").asText()).isEqualTo("MOYEN");
        assertThat(updated.get("previousLevel").asText()).isEqualTo("FAIBLE");
        assertThat(updated.get("latitude").asDouble()).isEqualTo(36.8085);
        assertThat(updated.get("occurredAt").asText()).isEqualTo("2026-12-26T12:00:00Z");
        assertThat(new ObjectMapper().readTree(zoneEvents().get(0).getPayload()).get("zoneId"))
                .isEqualTo(updated.get("zoneId"));
    }

    @Test
    void sameMessageTwicePublishesNothingNew() {
        service.ingest(incident("1", "5"));
        service.ingest(incident("1", "5"));
        assertThat(keys()).containsExactly("riskzone.created");
    }

    /** MS7 needs the zone of each incident, and MS2 does not know it. */
    @Test
    void validatedIncidentIsPublishedWithItsZone() throws Exception {
        service.ingest(incident("42", "4"));
        service.ingest(incident("42", "4"));
        List<OutboxEvent> located = events.stream()
                .filter(e -> e.getRoutingKey().equals("incident.located")).toList();
        JsonNode first = new ObjectMapper().readTree(located.get(0).getPayload());
        assertThat(zones).containsOnlyKeys(first.get("zone").asText());
        assertThat(first.get("incidentId").asText()).isEqualTo("42");
        assertThat(first.get("title").asText()).isEqualTo("Accident");
        assertThat(first.get("severity").asText()).isEqualTo("HIGH");
        assertThat(new ObjectMapper().readTree(located.get(1).getPayload()).get("eventId")).isEqualTo(first.get("eventId"));
    }

    @Test
    void eventWithoutPositionIsRefused() {
        assertThatThrownBy(() -> service.ingest(new IncidentEvent("1", "ACCIDENT", null, null, "3", null)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(incidents).isEmpty();
    }

    @Test
    void recomputeDropsIncidentsNoLongerValidatedInMs2() {
        service.ingest(incident("1", "5"));
        when(ms2.fetchValidatedIncidents(any())).thenReturn(Optional.of(List.of(
                new Ms2IncidentDto("2", "AGRESSION", 36.8, 10.18, "3", "2026-12-25T10:00:00", "VALIDE"))));
        assertThat(service.recompute("token", "admin").ms2Synced()).isTrue();
        assertThat(incidents).containsOnlyKeys("2");
    }

    @Test
    void recomputeKeepsLocalDataWhenMs2IsDown() {
        service.ingest(incident("1", "5"));
        when(ms2.fetchValidatedIncidents(any())).thenReturn(Optional.empty());
        assertThat(service.recompute("token", "admin").ms2Synced()).isFalse();
        assertThat(incidents).containsOnlyKeys("1");
    }
}
