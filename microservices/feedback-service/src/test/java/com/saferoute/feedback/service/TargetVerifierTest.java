package com.saferoute.feedback.service;

import com.saferoute.feedback.client.IncidentClient;
import com.saferoute.feedback.client.RiskZoneClient;
import com.saferoute.feedback.client.RouteClient;
import com.saferoute.feedback.entity.TypeCible;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Une zone est vérifiée auprès du MS5 même quand la vérification des autres cibles est désactivée. */
class TargetVerifierTest {

    private final IncidentClient incidents = mock(IncidentClient.class);
    private final RiskZoneClient zones = mock(RiskZoneClient.class);
    private final TargetVerifier verifier =
            new TargetVerifier(incidents, mock(RouteClient.class), zones, false, true);

    @Test
    void zoneInconnueRefusee() {
        when(zones.get("zone-0-0")).thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND));
        assertThatThrownBy(() -> verifier.verify(TypeCible.ZONE, "zone-0-0"))
                .isInstanceOf(ResponseStatusException.class);
    }

    @Test
    void incidentNonVerifieSansMs2() {
        verifier.verify(TypeCible.INCIDENT, "12");
        verifyNoInteractions(incidents);
    }
}
