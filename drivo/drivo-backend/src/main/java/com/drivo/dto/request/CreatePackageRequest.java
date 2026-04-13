package com.drivo.dto.request;
import com.drivo.package_delivery.Package;
import jakarta.validation.constraints.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class CreatePackageRequest {
    @NotBlank private String originCity;
    @NotNull  private BigDecimal originLat;
    @NotNull  private BigDecimal originLng;
    @NotBlank private String destinationCity;
    @NotNull  private BigDecimal destinationLat;
    @NotNull  private BigDecimal destinationLng;
    @NotNull  private Package.SizeCategory sizeCategory;
    @NotNull @DecimalMin("0.01") private BigDecimal weightKg;
    private boolean fragile;
    private boolean urgent;
    private LocalDate deadlineDate;
    @NotNull @DecimalMin("0.01") private BigDecimal offeredPrice;
    private String notes;
}
