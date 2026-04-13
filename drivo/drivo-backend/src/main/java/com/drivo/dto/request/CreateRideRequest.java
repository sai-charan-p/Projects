package com.drivo.dto.request;

import com.drivo.ride.Ride;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class CreateRideRequest {
    @NotBlank              private String        originCity;
    @NotNull               private BigDecimal    originLat;
    @NotNull               private BigDecimal    originLng;
    @NotBlank              private String        destinationCity;
    @NotNull               private BigDecimal    destinationLat;
    @NotNull               private BigDecimal    destinationLng;
    @NotNull               private Ride.VehicleType vehicleType;
    @Min(1) @Max(14)       private int           seatsAvailable;
    @NotNull @DecimalMin("0.10") @DecimalMax("5.00")
                           private BigDecimal    ratePerMile;
    @NotNull @Future       private LocalDateTime departureTime;
    @Size(max = 1000)      private String        notes;
}
