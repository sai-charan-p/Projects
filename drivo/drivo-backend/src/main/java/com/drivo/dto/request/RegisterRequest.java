package com.drivo.dto.request;

import com.drivo.user.User;
import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class RegisterRequest {
    @NotBlank @Size(max = 100) private String name;
    @NotBlank @Email           private String email;
    @Size(max = 20)            private String phone;
    @NotBlank @Size(min = 8)   private String password;
    @NotNull                   private User.Role role;
}
