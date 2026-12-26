package com.saferoute.riskzoneservice.service;

import com.saferoute.riskzoneservice.config.RiskProperties;
import com.saferoute.riskzoneservice.entity.RiskLevel;
import com.saferoute.riskzoneservice.entity.RiskZone;
import com.saferoute.riskzoneservice.entity.ValidatedIncident;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class RiskCalculatorTest {

    /** "now" is frozen so the tests give the same result every day. */
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-11-22T12:00:00Z"), ZoneOffset.UTC);
    private static final LocalDateTime NOW = LocalDateTime.now(CLOCK);

    private static final RiskProperties PROPS = new RiskProperties(
            0.0045, 100, 200, 20, 34, 67, 30, 90, 5000,
            new RiskProperties.Rabbit("saferoute.exchange", "riskzone.incidents.queue", "riskzone.incidents.dlq"));

    private final RiskCalculator calculator = new RiskCalculator(PROPS, CLOCK);

    private static ValidatedIncident incident(double lat, double lng, int gravity, int daysAgo) {
        return ValidatedIncident.builder().incidentId(lat + "/" + lng + "/" + daysAgo)
                .latitude(lat).longitude(lng).gravity(gravity).date(NOW.minusDays(daysAgo)).build();
    }

    @Test
    void emptyListGivesNoZone() {
        assertThat(calculator.computeZones(List.of())).isEmpty();
    }

    @Test
    void closeIncidentsAreGroupedInOneZoneAndFarOnesInAnother() {
        List<RiskZone> zones = calculator.computeZones(List.of(
                incident(36.8085, 10.1400, 5, 1),
                incident(36.8080, 10.1410, 5, 1),     // ~100 m from the first -> same cell
                incident(36.7000, 10.3000, 2, 1)));   // ~19 km away -> other cell

        assertThat(zones).hasSize(2);
        assertThat(zones).extracting(RiskZone::getIncidentCount).containsExactlyInAnyOrder(2, 1);
    }

    @Test
    void samePlaceKeepsTheSameZoneId() {
        String before = calculator.computeZones(List.of(incident(36.8085, 10.1400, 5, 1))).get(0).getId();
        String after = calculator.computeZones(List.of(
                incident(36.8085, 10.1400, 5, 1),
                incident(36.8080, 10.1410, 2, 1))).get(0).getId();
        assertThat(after).isEqualTo(before);
    }

    @Test
    void centerIsTheAverageAndStoredAsLngLat() {
        RiskZone zone = calculator.computeZones(List.of(
                incident(36.8080, 10.1400, 3, 1),
                incident(36.8090, 10.1410, 3, 1))).get(0);

        // GeoJSON: X = longitude, Y = latitude
        assertThat(zone.getCenter().getX()).isCloseTo(10.1405, within(1e-9));
        assertThat(zone.getCenter().getY()).isCloseTo(36.8085, within(1e-9));
    }

    @Test
    void radiusHasAMinimumOf200Meters() {
        RiskZone zone = calculator.computeZones(List.of(incident(36.8085, 10.1400, 3, 1))).get(0);
        assertThat(zone.getRadiusMeters()).isEqualTo(200);
    }

    @Test
    void radiusIsFarthestIncidentPlusMargin() {
        // two points ~333 m apart (0.003 deg of latitude) -> each is ~167 m from the center -> 167 + 100 = 267
        RiskZone zone = calculator.computeZones(List.of(
                incident(36.8060, 10.1400, 3, 1),
                incident(36.8090, 10.1400, 3, 1))).get(0);
        assertThat(zone.getRadiusMeters()).isBetween(260.0, 275.0);
    }

    @Test
    void scoreUsesGravityAndRecency() {
        // 4 (recent) + 5 x 0.6 (60 days) + 4 x 0.3 (200 days) = 8.2 -> 8.2 / 20 x 100 = 41 -> MOYEN
        RiskZone zone = calculator.computeZones(List.of(
                incident(36.8085, 10.1400, 4, 5),
                incident(36.8086, 10.1401, 5, 60),
                incident(36.8087, 10.1402, 4, 200))).get(0);

        assertThat(zone.getRiskScore()).isEqualTo(41);
        assertThat(zone.getLevel()).isEqualTo(RiskLevel.MOYEN);
    }

    @Test
    void scoreIsCappedAt100() {
        List<ValidatedIncident> many = List.of(
                incident(36.8085, 10.1400, 5, 1), incident(36.8085, 10.1401, 5, 1),
                incident(36.8085, 10.1402, 5, 1), incident(36.8085, 10.1403, 5, 1),
                incident(36.8085, 10.1404, 5, 1), incident(36.8085, 10.1405, 5, 1));
        RiskZone zone = calculator.computeZones(many).get(0);
        assertThat(zone.getRiskScore()).isEqualTo(100);
        assertThat(zone.getLevel()).isEqualTo(RiskLevel.ELEVE);
    }

    @Test
    void levelThresholds() {
        assertThat(calculator.levelOf(0)).isEqualTo(RiskLevel.FAIBLE);
        assertThat(calculator.levelOf(33)).isEqualTo(RiskLevel.FAIBLE);
        assertThat(calculator.levelOf(34)).isEqualTo(RiskLevel.MOYEN);
        assertThat(calculator.levelOf(66)).isEqualTo(RiskLevel.MOYEN);
        assertThat(calculator.levelOf(67)).isEqualTo(RiskLevel.ELEVE);
        assertThat(calculator.levelOf(100)).isEqualTo(RiskLevel.ELEVE);
    }

    @Test
    void recencyFactor() {
        assertThat(calculator.recencyFactor(NOW.minusDays(10), NOW)).isEqualTo(1.0);
        assertThat(calculator.recencyFactor(NOW.minusDays(45), NOW)).isEqualTo(0.6);
        assertThat(calculator.recencyFactor(NOW.minusDays(365), NOW)).isEqualTo(0.3);
        assertThat(calculator.recencyFactor(null, NOW)).isEqualTo(1.0);
    }

    @Test
    void gravityAcceptsNumbersAndWords() {
        assertThat(RiskCalculator.gravityWeight("4")).isEqualTo(4);
        assertThat(RiskCalculator.gravityWeight("9")).isEqualTo(5);      // clamped
        assertThat(RiskCalculator.gravityWeight("LOW")).isEqualTo(1);
        assertThat(RiskCalculator.gravityWeight("medium")).isEqualTo(3);
        assertThat(RiskCalculator.gravityWeight("HIGH")).isEqualTo(5);
        assertThat(RiskCalculator.gravityWeight("ÉLEVÉE")).isEqualTo(5); // accents removed
        assertThat(RiskCalculator.gravityWeight(null)).isEqualTo(3);
        assertThat(RiskCalculator.gravityWeight("???")).isEqualTo(3);
    }

    @Test
    void haversineKnownDistance() {
        // 0.001 degree of latitude ~ 111 m
        assertThat(RiskCalculator.haversineMeters(36.808, 10.140, 36.809, 10.140)).isCloseTo(111.2, within(0.5));
    }
}
