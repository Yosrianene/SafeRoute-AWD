package com.saferoute.riskzoneservice.dto;

import java.time.LocalDateTime;

/** Answer of POST /risk-zones/recompute. ms2Synced = false means MS2 was unreachable and local data was used. */
public record RecomputeResponse(
        int zones,
        int incidentsUsed,
        boolean ms2Synced,
        int ms2IncidentsImported,
        LocalDateTime computedAt
) {
}
