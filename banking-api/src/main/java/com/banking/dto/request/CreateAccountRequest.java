package com.banking.dto.request;

import com.banking.entity.AccountType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateAccountRequest {

    @NotNull(message = "Account type is required")
    private AccountType type;

    @Size(max = 3)
    private String currency = "USD";
}
