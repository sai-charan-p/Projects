package com.banking.service;

import com.banking.dto.*;
import com.banking.entity.*;
import com.banking.exception.BadRequestException;
import com.banking.exception.ResourceNotFoundException;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import com.banking.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final UserRepository userRepository;

    @Transactional
    public TransactionResponse transfer(TransferRequest request, String username) {
        Account source = getActiveAccount(request.getSourceAccountNumber());
        Account target = getActiveAccount(request.getTargetAccountNumber());

        if (!source.getOwner().getUsername().equals(username))
            throw new AccessDeniedException("You do not own the source account");
        if (source.getAccountNumber().equals(target.getAccountNumber()))
            throw new BadRequestException("Source and target accounts must be different");
        if (source.getBalance().compareTo(request.getAmount()) < 0)
            throw new BadRequestException("Insufficient funds");

        source.setBalance(source.getBalance().subtract(request.getAmount()));
        target.setBalance(target.getBalance().add(request.getAmount()));
        accountRepository.save(source);
        accountRepository.save(target);

        Transaction tx = Transaction.builder()
                .referenceNumber(generateRef())
                .transactionType(TransactionType.TRANSFER)
                .amount(request.getAmount())
                .currencyCode(source.getCurrencyCode())
                .sourceAccount(source)
                .targetAccount(target)
                .description(request.getDescription())
                .status(TransactionStatus.COMPLETED)
                .build();
        return toResponse(transactionRepository.save(tx));
    }

    @Transactional
    public TransactionResponse deposit(String accountNumber, DepositWithdrawRequest request, String username) {
        Account account = getActiveAccount(accountNumber);
        if (!account.getOwner().getUsername().equals(username))
            throw new AccessDeniedException("You do not own this account");

        account.setBalance(account.getBalance().add(request.getAmount()));
        accountRepository.save(account);

        Transaction tx = Transaction.builder()
                .referenceNumber(generateRef())
                .transactionType(TransactionType.DEPOSIT)
                .amount(request.getAmount())
                .currencyCode(account.getCurrencyCode())
                .targetAccount(account)
                .description(request.getDescription())
                .status(TransactionStatus.COMPLETED)
                .build();
        return toResponse(transactionRepository.save(tx));
    }

    @Transactional
    public TransactionResponse withdraw(String accountNumber, DepositWithdrawRequest request, String username) {
        Account account = getActiveAccount(accountNumber);
        if (!account.getOwner().getUsername().equals(username))
            throw new AccessDeniedException("You do not own this account");
        if (account.getBalance().compareTo(request.getAmount()) < 0)
            throw new BadRequestException("Insufficient funds");

        account.setBalance(account.getBalance().subtract(request.getAmount()));
        accountRepository.save(account);

        Transaction tx = Transaction.builder()
                .referenceNumber(generateRef())
                .transactionType(TransactionType.WITHDRAWAL)
                .amount(request.getAmount())
                .currencyCode(account.getCurrencyCode())
                .sourceAccount(account)
                .description(request.getDescription())
                .status(TransactionStatus.COMPLETED)
                .build();
        return toResponse(transactionRepository.save(tx));
    }

    @Transactional(readOnly = true)
    public Page<TransactionResponse> getTransactionHistory(String accountNumber, String username, Pageable pageable) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        if (!account.getOwner().getUsername().equals(username))
            throw new AccessDeniedException("You do not own this account");
        return transactionRepository.findByAccountId(account.getId(), pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<TransactionResponse> getMyTransactions(String username, Pageable pageable) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return transactionRepository.findByUserId(user.getId(), pageable).map(this::toResponse);
    }

    private Account getActiveAccount(String accountNumber) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + accountNumber));
        if (account.getStatus() != AccountStatus.ACTIVE)
            throw new BadRequestException("Account " + accountNumber + " is not active");
        return account;
    }

    private String generateRef() {
        return "TXN-" + UUID.randomUUID().toString().toUpperCase().substring(0, 12);
    }

    private TransactionResponse toResponse(Transaction tx) {
        return TransactionResponse.builder()
                .id(tx.getId())
                .referenceNumber(tx.getReferenceNumber())
                .transactionType(tx.getTransactionType())
                .amount(tx.getAmount())
                .currencyCode(tx.getCurrencyCode())
                .sourceAccountNumber(tx.getSourceAccount() != null ? tx.getSourceAccount().getAccountNumber() : null)
                .targetAccountNumber(tx.getTargetAccount() != null ? tx.getTargetAccount().getAccountNumber() : null)
                .status(tx.getStatus())
                .description(tx.getDescription())
                .createdAt(tx.getCreatedAt())
                .build();
    }
}
