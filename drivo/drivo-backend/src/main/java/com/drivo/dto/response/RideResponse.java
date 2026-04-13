package com.drivo.dto.response;

import com.drivo.ride.Ride;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data @Builder
public class RideResponse {
    private Long          id;
    private Long          driverId;
    private String        driverName;
    private BigDecimal    driverRating;
    private int           driverTrips;
    private String        originCity;
    private BigDecimal    originLat;
    private BigDecimal    originLng;
    private String        destinationCity;
    private BigDecimal    destinationLat;
    private BigDecimal    destinationLng;
    private String        vehicleType;
    private int           seatsAvailable;
    private int           seatsTotal;
    private BigDecimal    ratePerMile;
    private LocalDateTime departureTime;
    private String        notes;
    private String        status;
    private BigDecimal    distanceMiles;
    private LocalDateTime createdAt;

    public static RideResponse from(Ride r) {
        return RideResponse.builder()
                .id(r.getId())
                .driverId(r.getDriver().getId())
                .driverName(r.getDriver().getName())
                .driverRating(r.getDriver().getAvgRating())
                .driverTrips(r.getDriver().getTotalTrips())
                .originCity(r.getOriginCity())
                .originLat(r.getOriginLat())
                .originLng(r.getOriginLng())
                .destinationCity(r.getDestinationCity())
                .destinationLat(r.getDestinationLat())
                .destinationLng(r.getDestinationLng())
                .vehicleType(r.getVehicleType().name())
                .seatsAvailable(r.getSeatsAvailable())
                .seatsTotal(r.getSeatsTotal())
                .ratePerMile(r.getRatePerMile())
                .departureTime(r.getDepartureTime())
                .notes(r.getNotes())
                .status(r.getStatus().name())
                .distanceMiles(r.getDistanceMiles())
                .createdAt(r.getCreatedAt())
                .build();
    }
}
