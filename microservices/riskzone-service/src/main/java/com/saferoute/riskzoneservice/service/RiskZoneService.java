package com.saferoute.riskzoneservice.service;

import com.saferoute.riskzoneservice.client.IncidentServiceClient;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.saferoute.riskzoneservice.config.RabbitConfig;
import com.saferoute.riskzoneservice.config.RiskProperties;
import com.saferoute.riskzoneservice.dto.HeatmapPoint;
import com.saferoute.riskzoneservice.dto.IncidentEvent;
import com.saferoute.riskzoneservice.dto.LocatedIncidentEvent;
import com.saferoute.riskzoneservice.dto.Ms2IncidentDto;
import com.saferoute.riskzoneservice.dto.RecomputeResponse;
import com.saferoute.riskzoneservice.dto.RiskZoneEvent;
import com.saferoute.riskzoneservice.dto.RiskZoneResponse;
import com.saferoute.riskzoneservice.dto.ScoreResponse;
import com.saferoute.riskzoneservice.entity.OutboxEvent;
import com.saferoute.riskzoneservice.entity.RiskLevel;
import com.saferoute.riskzoneservice.entity.RiskZone;
import com.saferoute.riskzoneservice.entity.ValidatedIncident;
import com.saferoute.riskzoneservice.exception.ResourceNotFoundException;
import com.saferoute.riskzoneservice.repository.OutboxEventRepository;
import com.saferoute.riskzoneservice.repository.RiskZoneRepository;
import com.saferoute.riskzoneservice.repository.ValidatedIncidentRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.Comparator;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/** Business logic of MS5: read zones, score a point, heatmap, ingest incidents, recompute. */
@Slf4j
@Service
public class RiskZoneService {

    private final RiskZoneRepository zoneRepository;
    private final ValidatedIncidentRepository incidentRepository;
    private final OutboxEventRepository outbox;
    private final ObjectMapper json;
    private final MongoTemplate mongoTemplate;
    private final RiskCalculator calculator;
    private final IncidentServiceClient incidentClient;
    private final RiskProperties props;
    private final Clock clock;

    public RiskZoneService(RiskZoneRepository zoneRepository,
                           ValidatedIncidentRepository incidentRepository,
                           OutboxEventRepository outbox,
                           ObjectMapper json,
                           MongoTemplate mongoTemplate,
                           RiskCalculator calculator,
                           IncidentServiceClient incidentClient,
                           RiskProperties props,
                           Clock clock) {
        this.zoneRepository = zoneRepository;
        this.incidentRepository = incidentRepository;
        this.outbox = outbox;
        this.json = json;
        this.mongoTemplate = mongoTemplate;
        this.calculator = calculator;
        this.incidentClient = incidentClient;
        this.props = props;
        this.clock = clock;
    }

    // ------------------------------------------------------------------ READ

    public List<RiskZoneResponse> findAll(RiskLevel level) {
        List<RiskZone> zones = level == null
                ? zoneRepository.findAllByOrderByRiskScoreDesc()
                : zoneRepository.findByLevelOrderByRiskScoreDesc(level);
        return zones.stream().map(RiskZoneResponse::from).toList();
    }

    public RiskZoneResponse findById(String id) {
        return zoneRepository.findById(id)
                .map(RiskZoneResponse::from)
                .orElseThrow(() -> new ResourceNotFoundException("Risk zone not found: " + id));
    }

    /**
     * Risk of one GPS point (used by MS3 to compare routes).
     * 1) MongoDB $nearSphere (uses the 2dsphere index): zone centers less than 5 km away, nearest first.
     * 2) Keep only the zones whose circle really contains the point (distance <= radius).
     * 3) Answer with the most dangerous one, or score 0 / FAIBLE if none.
     */
    public ScoreResponse scoreAt(double lat, double lng) {
        GeoJsonPoint point = new GeoJsonPoint(lng, lat);   // [longitude, latitude] !
        Query query = new Query(Criteria.where("center").nearSphere(point)
                .maxDistance(props.scoreSearchRadiusMeters()));   // meters, because center is GeoJSON
        List<RiskZone> nearby = mongoTemplate.find(query, RiskZone.class);

        return nearby.stream()
                .filter(z -> RiskCalculator.haversineMeters(lat, lng, z.getCenter().getY(), z.getCenter().getX())
                        <= z.getRadiusMeters())
                .max(Comparator.comparingInt(RiskZone::getRiskScore))
                .map(z -> new ScoreResponse(lat, lng, z.getRiskScore(), z.getLevel(), z.getId()))
                .orElse(ScoreResponse.safe(lat, lng));
    }

    /** One heatmap point per validated incident; weight 0..1 = gravity x recency / 5. */
    public List<HeatmapPoint> heatmap() {
        LocalDateTime now = LocalDateTime.now(clock);
        return incidentRepository.findAll().stream()
                .map(i -> new HeatmapPoint(i.getLatitude(), i.getLongitude(),
                        Math.round(calculator.incidentWeight(i, now) / 5.0 * 100) / 100.0))
                .toList();
    }

    // ------------------------------------------------------------------ WRITE

    /**
     * incident.validated: store our copy, recompute, then publish the incident with its zone (for MS7).
     * Same id twice -> overwritten, not duplicated.
     */
    public synchronized void ingest(IncidentEvent event) {
        if (event.incidentId() == null || event.latitude() == null || event.longitude() == null) {
            throw new IllegalArgumentException("Event without incidentId/latitude/longitude: " + event);
        }
        ValidatedIncident incident = toIncident(event.incidentId(), event.type(), event.latitude(), event.longitude(),
                event.gravite(), event.date(), "RABBITMQ");
        incidentRepository.save(incident);
        recomputeFromLocal();
        String zoneId = calculator.zoneIdAt(incident.getLatitude(), incident.getLongitude());
        outbox.save(toOutbox(RabbitConfig.INCIDENT_LOCATED, LocatedIncidentEvent.of(incident, zoneId, clock.instant())));
    }

    /** incident.revoked: a validated incident was rejected or deleted in MS2, so it no longer counts. */
    public synchronized void revoke(IncidentEvent event) {
        if (event.incidentId() == null) {
            throw new IllegalArgumentException("Event without incidentId: " + event);
        }
        incidentRepository.deleteById(event.incidentId());
        recomputeFromLocal();
    }

    /**
     * POST /recompute (ADMIN). First sync with MS2 (forwarding the admin token);
     * if MS2 is down, continue with the local copy. Then recompute the zones.
     */
    public synchronized RecomputeResponse recompute(String bearerToken, String adminId) {
        log.info("Recompute requested by admin {}", adminId);
        Optional<List<Ms2IncidentDto>> fromMs2 = incidentClient.fetchValidatedIncidents(bearerToken);
        int imported = fromMs2.map(this::syncWithMs2).orElse(0);
        int[] result = recomputeFromLocal();
        return new RecomputeResponse(result[0], result[1], fromMs2.isPresent(), imported, LocalDateTime.now(clock));
    }

    /** Our copy becomes the same as MS2's validated incidents. */
    private int syncWithMs2(List<Ms2IncidentDto> validated) {
        List<ValidatedIncident> incidents = validated.stream()
                .filter(d -> d.id() != null && d.latitude() != null && d.longitude() != null)
                .map(d -> toIncident(d.id(), d.type(), d.latitude(), d.longitude(), d.gravite(), d.date(), "MS2_SYNC"))
                .toList();
        Set<String> ids = incidents.stream().map(ValidatedIncident::getIncidentId).collect(Collectors.toSet());
        incidentRepository.deleteAll(incidentRepository.findAll().stream()
                .filter(i -> !ids.contains(i.getIncidentId()))
                .toList());
        incidentRepository.saveAll(incidents);
        return incidents.size();
    }

    /**
     * Recomputes the zones from validated_incidents and saves only what changed.
     * Each change also creates an event for RabbitMQ. Events are saved first: after a crash
     * an event may be sent twice, but never lost. Returns {zones, incidents}.
     */
    public synchronized int[] recomputeFromLocal() {
        List<ValidatedIncident> incidents = incidentRepository.findAll();
        List<RiskZone> zones = calculator.computeZones(incidents);
        Map<String, RiskZone> removed = new HashMap<>();
        zoneRepository.findAll().forEach(z -> removed.put(z.getId(), z));

        Instant now = clock.instant();
        List<RiskZone> changed = new ArrayList<>();
        List<RiskZoneEvent> events = new ArrayList<>();
        for (RiskZone zone : zones) {
            RiskZone before = removed.remove(zone.getId());
            if (before == null) {
                events.add(RiskZoneEvent.changed(RabbitConfig.ZONE_CREATED, zone, null, now));
            } else if (!sameRisk(before, zone)) {
                events.add(RiskZoneEvent.changed(RabbitConfig.ZONE_UPDATED, zone, before.getLevel(), now));
            } else {
                continue;
            }
            changed.add(zone);
        }
        removed.values().forEach(z -> events.add(RiskZoneEvent.removed(RabbitConfig.ZONE_REMOVED, z, now)));

        outbox.saveAll(events.stream().map(e -> toOutbox(e.eventType(), e)).toList());
        zoneRepository.saveAll(changed);
        zoneRepository.deleteAll(removed.values());
        log.info("Recompute done: {} incidents -> {} zones, {} change(s)",
                incidents.size(), zones.size(), events.size());
        return new int[]{zones.size(), incidents.size()};
    }

    // ------------------------------------------------------------------ helpers
    private static boolean sameRisk(RiskZone a, RiskZone b) {
        return a.getRiskScore() == b.getRiskScore()
                && a.getLevel() == b.getLevel()
                && a.getIncidentCount() == b.getIncidentCount()
                && a.getRadiusMeters() == b.getRadiusMeters()
                && a.getCenter().equals(b.getCenter());
    }

    private OutboxEvent toOutbox(String routingKey, Object event) {
        try {
            return new OutboxEvent(null, routingKey, json.writeValueAsString(event));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Event cannot be written as JSON: " + event, e);
        }
    }


    private ValidatedIncident toIncident(String id, String type, double lat, double lng,
                                         String gravite, String date, String source) {
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
            throw new IllegalArgumentException("Invalid coordinates lat=" + lat + " lng=" + lng);
        }
        return ValidatedIncident.builder()
                .incidentId(id)
                .type(type)
                .latitude(lat)
                .longitude(lng)
                .gravity(RiskCalculator.gravityWeight(gravite))
                .date(parseDate(date))
                .source(source)
                .build();
    }

    /** Accepts "2026-11-20T08:30:00", "2026-11-20T08:30:00Z", "2026-11-20" ... ; missing -> now. */
    private LocalDateTime parseDate(String raw) {
        if (raw == null || raw.isBlank()) {
            return LocalDateTime.now(clock);
        }
        try {
            return LocalDateTime.parse(raw);
        } catch (DateTimeParseException ignored) { /* try next format */ }
        try {
            return OffsetDateTime.parse(raw).atZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime();
        } catch (DateTimeParseException ignored) { /* try next format */ }
        try {
            return LocalDate.parse(raw).atStartOfDay();
        } catch (DateTimeParseException ignored) { /* try next format */ }
        try {
            return LocalDateTime.ofInstant(Instant.ofEpochMilli(Long.parseLong(raw)), ZoneId.systemDefault());
        } catch (NumberFormatException ignored) { /* give up */ }
        log.warn("Unreadable incident date '{}', using now", raw);
        return LocalDateTime.now(clock);
    }
}
