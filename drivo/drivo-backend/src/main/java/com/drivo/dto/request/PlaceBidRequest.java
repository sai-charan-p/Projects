package com.drivo.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class PlaceBidRequest {
    @NotBlank              private String     pickupCity;
    @NotNull               private BigDecimal pickupLat;
    @NotNull               private BigDecimal pickupLng;
    @NotBlank              private String     dropoffCity;
    @NotNull               private BigDecimal dropoffLat;
    @NotNull               private BigDecimal dropoffLng;
    @NotNull @DecimalMin("0.10") private BigDecimal bidRate;
    @Size(max = 500)       private String     message;
}
