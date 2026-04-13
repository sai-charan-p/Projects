package com.drivo;

import com.drivo.util.GeoUtils;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;

class GeoUtilsTest {

    @Test
    void haversine_chicagoToDetroit_approximately280Miles() {
        // Chicago (41.8781, -87.6298) → Detroit (42.3314, -83.0458)
        double dist = GeoUtils.haversine(41.8781, -87.6298, 42.3314, -83.0458);
        assertThat(dist).isBetween(270.0, 290.0);
    }

    @Test
    void haversine_samePoint_returnsZero() {
        double dist = GeoUtils.haversine(40.0, -75.0, 40.0, -75.0);
        assertThat(dist).isLessThan(0.01);
    }

    @Test
    void isOnRoute_midpointCity_returnsTrue() {
        // Is Toledo, OH (roughly between Chicago and Detroit) on route?
        boolean onRoute = GeoUtils.isOnRoute(
                41.8781, -87.6298,  // Chicago
                42.3314, -83.0458,  // Detroit
                41.6639, -83.5552,  // Toledo, OH
                1.3
        );
        assertThat(onRoute).isTrue();
    }

    @Test
    void isOnRoute_farOffPoint_returnsFalse() {
        // Is Miami on a Chicago→Detroit route? No.
        boolean onRoute = GeoUtils.isOnRoute(
                41.8781, -87.6298,
                42.3314, -83.0458,
                25.7617, -80.1918,  // Miami
                1.3
        );
        assertThat(onRoute).isFalse();
    }
}
