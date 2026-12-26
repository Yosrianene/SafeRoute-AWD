package com.saferoute.riskzoneservice.service;

import com.saferoute.riskzoneservice.config.RiskProperties;
import com.saferoute.riskzoneservice.entity.RiskLevel;
import com.saferoute.riskzoneservice.entity.RiskZone;
import com.saferoute.riskzoneservice.entity.ValidatedIncident;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * THE RISK ALGORITHM (pure Java, no database -> easy to unit test).
 *
 *  1. GRID     : cut the map into square cells of ~500 m (cellSizeDegrees = 0.0045 deg of latitude).
 *                Every incident falls into exactly one cell: row = floor(lat / size), col = floor(lng / size).
 *  2. CENTER   : for each cell that has incidents, center = average latitude / average longitude.
 *  3. RADIUS   : farthest incident from the center (Haversine distance) + margin, minimum 200 m.
 *  4. RAW SCORE: sum over the incidents of  gravity (1..5)  x  recency factor
 *                (1.0 if < 30 days, 0.6 if < 90 days, 0.3 if older).
 *  5. SCORE    : riskScore = min(100, round(rawScore / scoreCap x 100))   (scoreCap = 20 by default)
 *  6. LEVEL    : FAIBLE if score < 34, MOYEN if 34..66, ELEVE if >= 67.
 */
@Component
public class RiskCalculator {

    private static final double EARTH_RADIUS_METERS = 6_371_000;

    private final RiskProperties props;
    private final Clock clock;

    public RiskCalculator(RiskProperties props, Clock clock) {
        this.props = props;
        this.clock = clock;
    }

    /** Builds all the risk zones from a list of validated incidents. Empty list -> no zone. */
    public List<RiskZone> computeZones(List<ValidatedIncident> incidents) {
        LocalDateTime now = LocalDateTime.now(clock);

        // Step 1: group the incidents by grid cell (TreeMap = always the same order, nice for tests)
        Map<Cell, List<ValidatedIncident>> cells = new TreeMap<>();
        for (ValidatedIncident incident : incidents) {
            cells.computeIfAbsent(cellOf(incident.getLatitude(), incident.getLongitude()), c -> new ArrayList<>())
                 .add(incident);
        }

        // Steps 2..6 for every non-empty cell
        List<RiskZone> zones = new ArrayList<>();
        for (Map.Entry<Cell, List<ValidatedIncident>> entry : cells.entrySet()) {
            List<ValidatedIncident> group = entry.getValue();
            double centerLat = round6(group.stream().mapToDouble(ValidatedIncident::getLatitude).average().orElse(0));
            double centerLng = round6(group.stream().mapToDouble(ValidatedIncident::getLongitude).average().orElse(0));

            double farthest = group.stream()
                    .mapToDouble(i -> haversineMeters(centerLat, centerLng, i.getLatitude(), i.getLongitude()))
                    .max().orElse(0);
            double radius = Math.max(props.minRadiusMeters(), farthest + props.radiusMarginMeters());

            double rawScore = group.stream().mapToDouble(i -> incidentWeight(i, now)).sum();
            int score = normalise(rawScore);

            zones.add(RiskZone.builder()
                    .id(entry.getKey().zoneId())
                    .center(new GeoJsonPoint(centerLng, centerLat))   // GeoJSON = (longitude, latitude) !
                    .radiusMeters(Math.round(radius))
                    .riskScore(score)
                    .incidentCount(group.size())
                    .level(levelOf(score))
                    .lastUpdated(now)
                    .build());
        }
        return zones;
    }

    /** 6 decimals = 10 cm. Avoids fake "changes" caused by floating point noise. */
    private static double round6(double value) {
        return Math.round(value * 1e6) / 1e6;
    }

    /** Id of the zone that an incident at this point belongs to. */
    public String zoneIdAt(double lat, double lng) {
        return cellOf(lat, lng).zoneId();
    }

    /** Which grid cell does a GPS point belong to? */
    Cell cellOf(double lat, double lng) {
        return new Cell((long) Math.floor(lat / props.cellSizeDegrees()),
                        (long) Math.floor(lng / props.cellSizeDegrees()));
    }

    /** Weight of one incident = gravity x recency factor. Also used by the heatmap. */
    public double incidentWeight(ValidatedIncident incident, LocalDateTime now) {
        return incident.getGravity() * recencyFactor(incident.getDate(), now);
    }

    /** Recent incidents count more than old ones. */
    public double recencyFactor(LocalDateTime date, LocalDateTime now) {
        if (date == null) {
            return 1.0;
        }
        long days = ChronoUnit.DAYS.between(date, now);
        if (days < props.recentDays()) {
            return 1.0;
        }
        if (days < props.mediumDays()) {
            return 0.6;
        }
        return 0.3;
    }

    /** rawScore -> 0..100 (capped). */
    public int normalise(double rawScore) {
        if (rawScore <= 0) {
            return 0;
        }
        return (int) Math.min(100, Math.round(rawScore / props.scoreCap() * 100));
    }

    public RiskLevel levelOf(int score) {
        if (score >= props.highThreshold()) {
            return RiskLevel.ELEVE;
        }
        if (score >= props.mediumThreshold()) {
            return RiskLevel.MOYEN;
        }
        return RiskLevel.FAIBLE;
    }

    /**
     * MS2 may send gravity as a number ("1".."5") or as a word (LOW / MEDIUM / HIGH, FAIBLE / MOYENNE / ELEVEE...).
     * We always convert it to a weight 1..5. Unknown -> 3 (medium), so nothing is lost.
     */
    public static int gravityWeight(String raw) {
        if (raw == null || raw.isBlank()) {
            return 3;
        }
        String value = Normalizer.normalize(raw.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")      // remove accents: ELEVEE == ELEVÉE
                .toUpperCase();
        try {
            long n = Math.round(Double.parseDouble(value));
            return (int) Math.max(1, Math.min(5, n));
        } catch (NumberFormatException notANumber) {
            return switch (value) {
                case "LOW", "FAIBLE", "MINEUR", "MINEURE", "LEGER", "LEGERE" -> 1;
                case "MEDIUM", "MOYEN", "MOYENNE", "MODERE", "MODEREE" -> 3;
                case "HIGH", "ELEVE", "ELEVEE", "GRAVE", "MAJEUR", "MAJEURE",
                     "CRITICAL", "CRITIQUE", "MORTEL", "TRES_GRAVE" -> 5;
                default -> 3;
            };
        }
    }

    /** Distance in meters between two GPS points on the Earth (Haversine formula). */
    public static double haversineMeters(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a));
    }

    /** A grid cell: row (latitude) and column (longitude). */
    record Cell(long row, long col) implements Comparable<Cell> {
        /** The id depends only on the place, so it survives a recompute (MS6 stores reviews by zone id). */
        String zoneId() {
            return "zone-" + row + "-" + col;
        }

        @Override
        public int compareTo(Cell o) {
            int byRow = Long.compare(row, o.row);
            return byRow != 0 ? byRow : Long.compare(col, o.col);
        }
    }
}
