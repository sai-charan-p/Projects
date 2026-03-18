package com.banking.dto;

import com.banking.entity.TransactionStatus;
import com.banking.entity.TransactionType;
import com.fasterxml.jackson.dataformat.xml.annotation.JacksonXmlRootElement;
import lombok.Builder;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@JacksonXmlRootElement(localName = "Transaction")
public class TransactionResponse {
    private Long id;
    private String referenceNumber;
    private TransactionType transactionType;
    private BigDecimal amount;
    private String currencyCode;
    private String sourceAccountNumber;
    private String targetAccountNumber;
    private TransactionStatus status;
    private String description;
    private LocalDateTime createdAt;
}
