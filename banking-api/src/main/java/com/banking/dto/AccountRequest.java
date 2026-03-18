package com.banking.dto;

import com.banking.entity.AccountType;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class AccountRequest {
    @NotNull
    private AccountType accountType;
    private String currencyCode = "USD";
}
