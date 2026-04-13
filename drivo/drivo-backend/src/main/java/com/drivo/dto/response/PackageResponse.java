package com.drivo.dto.response;
import com.drivo.package_delivery.Package;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;

@Data @Builder
public class PackageResponse {
    private Long id;
    private Long senderId;
    private String senderName;
    private BigDecimal senderRating;
    private String originCity;
    private BigDecimal originLat, originLng;
    private String destinationCity;
    private BigDecimal destinationLat, destinationLng;
    private String sizeCategory;
    private BigDecimal weightKg;
    private boolean fragile, urgent;
    private LocalDate deadlineDate;
    private BigDecimal offeredPrice, distanceMiles;
    private String notes, status;
    private String acceptedDriverName;
    private LocalDateTime createdAt;

    public static PackageResponse from(Package p) {
        return PackageResponse.builder()
                .id(p.getId())
                .senderId(p.getSender().getId())
                .senderName(p.getSender().getName())
                .senderRating(p.getSender().getAvgRating())
                .originCity(p.getOriginCity()).originLat(p.getOriginLat()).originLng(p.getOriginLng())
                .destinationCity(p.getDestinationCity()).destinationLat(p.getDestinationLat()).destinationLng(p.getDestinationLng())
                .sizeCategory(p.getSizeCategory().name()).weightKg(p.getWeightKg())
                .fragile(p.isFragile()).urgent(p.isUrgent())
                .deadlineDate(p.getDeadlineDate()).offeredPrice(p.getOfferedPrice()).distanceMiles(p.getDistanceMiles())
                .notes(p.getNotes()).status(p.getStatus().name())
                .acceptedDriverName(p.getAcceptedDriver() != null ? p.getAcceptedDriver().getName() : null)
                .createdAt(p.getCreatedAt()).build();
    }
}
