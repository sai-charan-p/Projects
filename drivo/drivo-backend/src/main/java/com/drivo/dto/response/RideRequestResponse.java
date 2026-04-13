package com.drivo.dto.response;
import com.drivo.riderequest.RideRequest;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;

@Data @Builder
public class RideRequestResponse {
    private Long id;
    private Long passengerId;
    private String passengerName;
    private BigDecimal passengerRating;
    private int passengerTrips;
    private boolean passengerVerified;
    private String originCity;
    private BigDecimal originLat, originLng;
    private String destinationCity;
    private BigDecimal destinationLat, destinationLng;
    private LocalDate requestedDate;
    private LocalTime requestedTime;
    private int seatsNeeded;
    private BigDecimal offerRate;
    private String vehiclePreference;
    private String notes;
    private BigDecimal distanceMiles;
    private String status;
    private LocalDateTime createdAt;

    public static RideRequestResponse from(RideRequest r) {
        return RideRequestResponse.builder()
                .id(r.getId())
                .passengerId(r.getPassenger().getId())
                .passengerName(r.getPassenger().getName())
                .passengerRating(r.getPassenger().getAvgRating())
                .passengerTrips(r.getPassenger().getTotalTrips())
                .passengerVerified(r.getPassenger().isVerified())
                .originCity(r.getOriginCity()).originLat(r.getOriginLat()).originLng(r.getOriginLng())
                .destinationCity(r.getDestinationCity()).destinationLat(r.getDestinationLat()).destinationLng(r.getDestinationLng())
                .requestedDate(r.getRequestedDate()).requestedTime(r.getRequestedTime())
                .seatsNeeded(r.getSeatsNeeded()).offerRate(r.getOfferRate())
                .vehiclePreference(r.getVehiclePreference() != null ? r.getVehiclePreference().name() : null)
                .notes(r.getNotes()).distanceMiles(r.getDistanceMiles())
                .status(r.getStatus().name()).createdAt(r.getCreatedAt()).build();
    }
}
