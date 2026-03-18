package com.banking.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * Login request — username + password credentials.
 * Server validates these, then issues a signed JWT (stateless — no session created).
 */
@Data
public class LoginRequest {

    @NotBlank(message = "Username is required")
    private String username;

    @NotBlank(message = "Password is required")
    private String password;
}
