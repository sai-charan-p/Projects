package com.drivo.util;
import org.springframework.stereotype.Component;

@Component
public class GeoUtils {
    private static final double EARTH_RADIUS_MILES = 3958.8;

    public static double haversine(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat/2)*Math.sin(dLat/2)
                 + Math.cos(Math.toRadians(lat1))*Math.cos(Math.toRadians(lat2))
                 * Math.sin(dLng/2)*Math.sin(dLng/2);
        return EARTH_RADIUS_MILES * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    }

    public static boolean isOnRoute(double oLat, double oLng, double dLat, double dLng,
                                     double wLat, double wLng, double factor) {
        double od = haversine(oLat, oLng, dLat, dLng);
        double ow = haversine(oLat, oLng, wLat, wLng);
        double wd = haversine(wLat, wLng, dLat, dLng);
        return (ow + wd) <= od * factor;
    }

    public static boolean isOnRoute(double oLat, double oLng, double dLat, double dLng,
                                     double wLat, double wLng) {
        return isOnRoute(oLat, oLng, dLat, dLng, wLat, wLng, 1.30);
    }

    public static double distanceMiles(double lat1, double lng1, double lat2, double lng2) {
        return Math.round(haversine(lat1, lng1, lat2, lng2) * 100.0) / 100.0;
    }
}
