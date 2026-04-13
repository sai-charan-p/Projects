package com.drivo.dto.response;

import lombok.*;

@Data @Builder
public class AuthResponse {
    private String  accessToken;
    private String  refreshToken;
    private String  tokenType;
    private long    expiresIn;
    private Long    userId;
    private String  name;
    private String  email;
    private String  role;
}
