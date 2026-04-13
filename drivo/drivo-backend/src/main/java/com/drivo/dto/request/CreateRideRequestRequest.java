package com.drivo.dto.request;
import com.drivo.riderequest.RideRequest;
import jakarta.validation.constraints.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.*;

@Data
public class CreateRideRequestRequest {
    @NotBlank  private String originCity;
    @NotNull   private BigDecimal originLat;
    @NotNull   private BigDecimal originLng;
    @NotBlank  private String destinationCity;
    @NotNull   private BigDecimal destinationLat;
    @NotNull   private BigDecimal destinationLng;
    @NotNull   private LocalDate requestedDate;
    @NotNull   private LocalTime requestedTime;
    @Min(1) @Max(14) private int seatsNeeded = 1;
    @NotNull @DecimalMin("0.10") private BigDecimal offerRate;
    private RideRequest.VehiclePreference vehiclePreference;
    private String notes;
}
