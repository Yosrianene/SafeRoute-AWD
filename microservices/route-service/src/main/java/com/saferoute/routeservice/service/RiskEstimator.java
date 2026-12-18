package com.saferoute.routeservice.service;

import org.springframework.stereotype.Component;

/**
 * Local estimation of the risk around a point (0 = very safe, 100 = very dangerous).
 *
 * <p>Deterministic simulation (the same point always gives the same value), used so that
 * route-service works on its own. It can later be replaced by data coming from the
 * Risk Zone Service without changing the rest of the code.
 */
@Component
public class RiskEstimator {

    /** Risk between 10 and 80 for the ~100 m cell containing the point. */
    public int riskAt(double lat, double lng) {
        long hash = Math.round(lat * 1000) * 73856093L ^ Math.round(lng * 1000) * 19349663L;
        return 10 + (int) Math.floorMod(hash, 71L);
    }
}
