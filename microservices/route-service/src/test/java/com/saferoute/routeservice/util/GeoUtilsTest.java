package com.saferoute.routeservice.util;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GeoUtilsTest {

    @Test
    void parsesLatLng() {
        double[] p = GeoUtils.parseLatLng("36.8065, 10.1815", "from");
        assertThat(p).containsExactly(36.8065, 10.1815);
    }

    @Test
    void rejectsInvalidLatLng() {
        assertThatThrownBy(() -> GeoUtils.parseLatLng("abc", "from")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GeoUtils.parseLatLng("120,10", "from")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GeoUtils.parseLatLng(null, "to")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void haversineTunisSfaxIsAbout270Km() {
        double km = GeoUtils.haversineKm(36.8065, 10.1815, 34.7406, 10.7603);
        assertThat(km).isBetween(220.0, 290.0);
    }

    @Test
    void currentUserPrefersHeaderThenParam() {
        assertThat(CurrentUser.resolve("7", 9L)).isEqualTo(7L);
        assertThat(CurrentUser.resolve(null, 9L)).isEqualTo(9L);
        assertThatThrownBy(() -> CurrentUser.resolve(null, null)).isInstanceOf(IllegalArgumentException.class);
    }
}
