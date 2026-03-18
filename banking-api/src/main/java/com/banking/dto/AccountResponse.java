package com.banking.dto;

import com.banking.entity.AccountStatus;
import com.banking.entity.AccountType;
import com.fasterxml.jackson.dataformat.xml.annotation.JacksonXmlRootElement;
import lombok.Builder;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@JacksonXmlRootElement(localName = "Account")
public class AccountResponse {
    private Long id;
    private String accountNumber;
    private AccountType accountType;
    private BigDecimal balance;
    private String currencyCode;
    private AccountStatus status;
    private String ownerName;
    private LocalDateTime createdAt;
}
