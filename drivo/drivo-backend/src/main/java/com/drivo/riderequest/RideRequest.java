package com.drivo.riderequest;

import com.drivo.ride.Ride;
import com.drivo.user.User;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;

@Entity @Table(name="ride_requests")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RideRequest {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;

    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="passenger_id",nullable=false)
    private User passenger;

    @Column(name="origin_city",nullable=false,length=100)      private String originCity;
    @Column(name="origin_lat",nullable=false,precision=9,scale=6) private BigDecimal originLat;
    @Column(name="origin_lng",nullable=false,precision=9,scale=6) private BigDecimal originLng;
    @Column(name="destination_city",nullable=false,length=100)  private String destinationCity;
    @Column(name="destination_lat",nullable=false,precision=9,scale=6) private BigDecimal destinationLat;
    @Column(name="destination_lng",nullable=false,precision=9,scale=6) private BigDecimal destinationLng;

    @Column(name="requested_date",nullable=false) private LocalDate requestedDate;
    @Column(name="requested_time",nullable=false) private LocalTime requestedTime;
    @Column(name="seats_needed",nullable=false)   private int seatsNeeded = 1;
    @Column(name="offer_rate",nullable=false,precision=5,scale=2) private BigDecimal offerRate;

    @Enumerated(EnumType.STRING) @Column(name="vehicle_preference")
    private VehiclePreference vehiclePreference;

    @Column(columnDefinition="TEXT") private String notes;
    @Column(name="distance_miles",precision=8,scale=2) private BigDecimal distanceMiles;

    @Enumerated(EnumType.STRING) @Column(nullable=false)
    private RequestStatus status = RequestStatus.OPEN;

    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="accepted_ride_id")
    private Ride acceptedRide;

    @Column(name="created_at",updatable=false) private LocalDateTime createdAt;
    @Column(name="updated_at")                 private LocalDateTime updatedAt;

    @PrePersist  protected void onCreate() { createdAt = updatedAt = LocalDateTime.now(); }
    @PreUpdate   protected void onUpdate() { updatedAt = LocalDateTime.now(); }

    public enum RequestStatus      { OPEN, ACCEPTED, EXPIRED, CANCELLED }
    public enum VehiclePreference  { SEDAN, MINI_SUV, LARGE_SUV, PICKUP, CARGO_VAN, MINIBUS }
}
