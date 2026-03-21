package com.banking.service;

import com.banking.dto.AccountRequest;
import com.banking.dto.AccountResponse;
import com.banking.entity.*;
import com.banking.exception.ResourceNotFoundException;
import com.banking.repository.AccountRepository;
import com.banking.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;
import java.util.Random;
import java.util.stream.Collectors;

@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final UserRepository userRepository;

    public AccountService(AccountRepository accountRepository, UserRepository userRepository) {
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public AccountResponse createAccount(AccountRequest request, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        String accountNumber = generateAccountNumber();
        Account account = Account.builder()
                .accountNumber(accountNumber)
                .accountType(request.getAccountType())
                .balance(BigDecimal.ZERO)
                .currencyCode(request.getCurrencyCode())
                .status(AccountStatus.ACTIVE)
                .owner(user)
                .build();
        return toResponse(accountRepository.save(account));
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> getMyAccounts(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return accountRepository.findByOwnerId(user.getId())
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public AccountResponse getAccountByNumber(String accountNumber, String username) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + accountNumber));
        validateOwnership(account, username);
        return toResponse(account);
    }

    @Transactional
    public AccountResponse updateAccountStatus(String accountNumber, AccountStatus status, String username) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        validateOwnership(account, username);
        account.setStatus(status);
        return toResponse(accountRepository.save(account));
    }

    private void validateOwnership(Account account, String username) {
        if (!account.getOwner().getUsername().equals(username)) {
            throw new AccessDeniedException("You do not own this account");
        }
    }

    private String generateAccountNumber() {
        String num;
        do {
            num = String.format("%010d", new Random().nextLong(10_000_000_000L));
        } while (accountRepository.existsByAccountNumber(num));
        return num;
    }

    public AccountResponse toResponse(Account account) {
        return AccountResponse.builder()
                .id(account.getId())
                .accountNumber(account.getAccountNumber())
                .accountType(account.getAccountType())
                .balance(account.getBalance())
                .currencyCode(account.getCurrencyCode())
                .status(account.getStatus())
                .ownerName(account.getOwner().getFullName())
                .createdAt(account.getCreatedAt())
                .build();
    }
}