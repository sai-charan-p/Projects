package com.banking.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class DepositWithdrawRequest {
    @NotNull
    @DecimalMin(value = "0.01")
    private BigDecimal amount;

    private String description;
}
