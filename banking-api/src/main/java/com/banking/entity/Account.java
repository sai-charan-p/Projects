package com.banking.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "accounts")
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_number", unique = true, nullable = false)
    private String accountNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "account_type", nullable = false)
    private AccountType accountType;

    @Column(nullable = false, precision = 19, scale = 4)
    private BigDecimal balance;

    @Column(name = "currency_code", nullable = false)
    private String currencyCode = "USD";

    @Enumerated(EnumType.STRING)
    private AccountStatus status;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User owner;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (status == null) status = AccountStatus.ACTIVE;
        if (currencyCode == null) currencyCode = "USD";
    }

    @PreUpdate
    protected void onUpdate() { updatedAt = LocalDateTime.now(); }

    // Getters
    public Long getId() { return id; }
    public String getAccountNumber() { return accountNumber; }
    public AccountType getAccountType() { return accountType; }
    public BigDecimal getBalance() { return balance; }
    public String getCurrencyCode() { return currencyCode; }
    public AccountStatus getStatus() { return status; }
    public User getOwner() { return owner; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    // Setters
    public void setId(Long id) { this.id = id; }
    public void setAccountNumber(String accountNumber) { this.accountNumber = accountNumber; }
    public void setAccountType(AccountType accountType) { this.accountType = accountType; }
    public void setBalance(BigDecimal balance) { this.balance = balance; }
    public void setCurrencyCode(String currencyCode) { this.currencyCode = currencyCode; }
    public void setStatus(AccountStatus status) { this.status = status; }
    public void setOwner(User owner) { this.owner = owner; }

    // Builder
    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private String accountNumber, currencyCode = "USD";
        private AccountType accountType;
        private BigDecimal balance;
        private AccountStatus status;
        private User owner;

        public Builder accountNumber(String v) { this.accountNumber = v; return this; }
        public Builder accountType(AccountType v) { this.accountType = v; return this; }
        public Builder balance(BigDecimal v) { this.balance = v; return this; }
        public Builder currencyCode(String v) { this.currencyCode = v; return this; }
        public Builder status(AccountStatus v) { this.status = v; return this; }
        public Builder owner(User v) { this.owner = v; return this; }

        public Account build() {
            Account a = new Account();
            a.accountNumber = this.accountNumber;
            a.accountType = this.accountType;
            a.balance = this.balance;
            a.currencyCode = this.currencyCode;
            a.status = this.status;
            a.owner = this.owner;
            return a;
        }
    }
}