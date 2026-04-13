package com.drivo.dto.response;

import com.drivo.bid.Bid;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data @Builder
public class BidResponse {
    private Long          id;
    private Long          rideId;
    private Long          passengerId;
    private String        passengerName;
    private BigDecimal    passengerRating;
    private String        pickupCity;
    private String        dropoffCity;
    private BigDecimal    bidRate;
    private BigDecimal    distanceMiles;
    private BigDecimal    estimatedTotal;
    private String        message;
    private String        status;
    private LocalDateTime createdAt;

    public static BidResponse from(Bid b) {
        BigDecimal total = b.getBidRate() != null && b.getDistanceMiles() != null
                ? b.getBidRate().multiply(b.getDistanceMiles()) : BigDecimal.ZERO;
        return BidResponse.builder()
                .id(b.getId())
                .rideId(b.getRide().getId())
                .passengerId(b.getPassenger().getId())
                .passengerName(b.getPassenger().getName())
                .passengerRating(b.getPassenger().getAvgRating())
                .pickupCity(b.getPickupCity())
                .dropoffCity(b.getDropoffCity())
                .bidRate(b.getBidRate())
                .distanceMiles(b.getDistanceMiles())
                .estimatedTotal(total)
                .message(b.getMessage())
                .status(b.getStatus().name())
                .createdAt(b.getCreatedAt())
                .build();
    }
}
