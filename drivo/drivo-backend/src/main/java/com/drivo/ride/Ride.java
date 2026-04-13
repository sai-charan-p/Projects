package com.drivo.ride;

import com.drivo.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "rides")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Ride {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "driver_id", nullable = false)
    private User driver;

    @Column(name = "origin_city", nullable = false, length = 100)
    private String originCity;

    @Column(name = "origin_lat", precision = 9, scale = 6)
    private BigDecimal originLat;

    @Column(name = "origin_lng", precision = 9, scale = 6)
    private BigDecimal originLng;

    @Column(name = "destination_city", nullable = false, length = 100)
    private String destinationCity;

    @Column(name = "destination_lat", precision = 9, scale = 6)
    private BigDecimal destinationLat;

    @Column(name = "destination_lng", precision = 9, scale = 6)
    private BigDecimal destinationLng;

    @Enumerated(EnumType.STRING)
    @Column(name = "vehicle_type", nullable = false)
    private VehicleType vehicleType;

    @Column(name = "seats_available", nullable = false)
    private int seatsAvailable;

    @Column(name = "seats_total", nullable = false)
    private int seatsTotal;

    @Column(name = "rate_per_mile", nullable = false, precision = 5, scale = 2)
    private BigDecimal ratePerMile;

    @Column(name = "departure_time", nullable = false)
    private LocalDateTime departureTime;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RideStatus status = RideStatus.OPEN;

    @Column(name = "distance_miles", precision = 8, scale = 2)
    private BigDecimal distanceMiles;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public enum VehicleType {
        SEDAN, MINI_SUV, LARGE_SUV, PICKUP, CARGO_VAN, MINIBUS
    }

    public enum RideStatus {
        OPEN, FULL, COMPLETED, CANCELLED
    }
}
