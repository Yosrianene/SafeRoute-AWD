package com.saferoute.routeservice.util;

/** Small geographic helpers. */
public final class GeoUtils {

    private static final double EARTH_RADIUS_KM = 6371.0;

    private GeoUtils() {
    }

    /** Straight-line distance in kilometres between two WGS84 points (Haversine). */
    public static double haversineKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    /** Distance in metres from point p to the segment [a, b]; points are {lat, lng}. Accurate at city scale. */
    public static double distanceToSegmentM(double[] p, double[] a, double[] b) {
        double metresPerDegree = Math.toRadians(1) * EARTH_RADIUS_KM * 1000;
        double cosLat = Math.cos(Math.toRadians(p[0]));
        double bx = (b[1] - a[1]) * cosLat;
        double by = b[0] - a[0];
        double px = (p[1] - a[1]) * cosLat;
        double py = p[0] - a[0];
        double squared = bx * bx + by * by;
        double t = squared == 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by) / squared));
        return Math.hypot(px - t * bx, py - t * by) * metresPerDegree;
    }

    /** Parses a {@code "lat,lng"} string. Throws {@link IllegalArgumentException} if invalid. */
    public static double[] parseLatLng(String value, String paramName) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("'" + paramName + "' is required (format: lat,lng)");
        }
        String[] parts = value.split(",");
        if (parts.length != 2) {
            throw new IllegalArgumentException("'" + paramName + "' must have the format lat,lng");
        }
        try {
            double lat = Double.parseDouble(parts[0].trim());
            double lng = Double.parseDouble(parts[1].trim());
            checkRange(lat, lng, paramName);
            return new double[]{lat, lng};
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("'" + paramName + "' must contain two numbers: lat,lng");
        }
    }

    public static void checkRange(double lat, double lng, String paramName) {
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
            throw new IllegalArgumentException("'" + paramName + "' is out of range (lat -90..90, lng -180..180)");
        }
    }
}
