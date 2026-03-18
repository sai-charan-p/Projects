package com.banking.dto;

import com.fasterxml.jackson.dataformat.xml.annotation.JacksonXmlRootElement;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JacksonXmlRootElement(localName = "AuthResponse")
public class AuthResponse {
    private String token;
    private String tokenType = "Bearer";
    private String username;
    private Set<String> roles;
    private Long expiresIn;
}
