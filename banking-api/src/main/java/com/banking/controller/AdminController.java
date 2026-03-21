package com.banking.controller;

import com.banking.dto.AccountResponse;
import com.banking.dto.ApiResponse;
import com.banking.entity.AccountStatus;
import com.banking.repository.AccountRepository;
import com.banking.repository.UserRepository;
import com.banking.service.AccountService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping(value = "/api/v1/admin",
        produces = {MediaType.APPLICATION_JSON_VALUE, MediaType.APPLICATION_XML_VALUE})
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AccountRepository accountRepository;
    private final UserRepository userRepository;
    private final AccountService accountService;

    @GetMapping("/accounts")
    public ResponseEntity<ApiResponse<List<AccountResponse>>> getAllAccounts() {
        List<AccountResponse> accounts = accountRepository.findAll()
                .stream().map(accountService::toResponse).collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success("All accounts retrieved", accounts));
    }

    @GetMapping("/accounts/user/{userId}")
    public ResponseEntity<ApiResponse<List<AccountResponse>>> getAccountsByUser(@PathVariable Long userId) {
        List<AccountResponse> accounts = accountRepository.findByOwnerId(userId)
                .stream().map(accountService::toResponse).collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success("User accounts retrieved", accounts));
    }

    @PatchMapping("/accounts/{accountNumber}/freeze")
    public ResponseEntity<ApiResponse<String>> freezeAccount(@PathVariable String accountNumber) {
        accountRepository.findByAccountNumber(accountNumber).ifPresent(acc -> {
            acc.setStatus(AccountStatus.FROZEN);
            accountRepository.save(acc);
        });
        return ResponseEntity.ok(ApiResponse.success("Account frozen", accountNumber));
    }
}
