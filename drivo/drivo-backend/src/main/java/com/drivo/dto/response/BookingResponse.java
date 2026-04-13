package com.drivo.dto.response;

import com.drivo.booking.Booking;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data @Builder
public class BookingResponse {
    private Long          id;
    private Long          rideId;
    private String        originCity;
    private String        destinationCity;
    private Long          passengerId;
    private String        passengerName;
    private Long          driverId;
    private String        driverName;
    private BigDecimal    agreedRate;
    private BigDecimal    distanceMiles;
    private BigDecimal    totalAmount;
    private BigDecimal    platformFee;
    private BigDecimal    driverAmount;
    private String        paymentStatus;
    private LocalDateTime createdAt;

    public static BookingResponse from(Booking b) {
        return BookingResponse.builder()
                .id(b.getId())
                .rideId(b.getRide().getId())
                .originCity(b.getRide().getOriginCity())
                .destinationCity(b.getRide().getDestinationCity())
                .passengerId(b.getPassenger().getId())
                .passengerName(b.getPassenger().getName())
                .driverId(b.getRide().getDriver().getId())
                .driverName(b.getRide().getDriver().getName())
                .agreedRate(b.getAgreedRate())
                .distanceMiles(b.getDistanceMiles())
                .totalAmount(b.getTotalAmount())
                .platformFee(b.getPlatformFee())
                .driverAmount(b.getDriverAmount())
                .paymentStatus(b.getPaymentStatus().name())
                .createdAt(b.getCreatedAt())
                .build();
    }
}
