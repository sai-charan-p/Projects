package com.drivo.dto.response;

import com.drivo.user.User;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data @Builder
public class UserResponse {
    private Long          id;
    private String        name;
    private String        email;
    private String        phone;
    private String        role;
    private boolean       verified;
    private String        profilePhotoUrl;
    private BigDecimal    avgRating;
    private int           totalTrips;
    private boolean       stripeConnected;
    private LocalDateTime createdAt;

    public static UserResponse from(User u) {
        return UserResponse.builder()
                .id(u.getId())
                .name(u.getName())
                .email(u.getEmail())
                .phone(u.getPhone())
                .role(u.getRole().name())
                .verified(u.isVerified())
                .profilePhotoUrl(u.getProfilePhotoUrl())
                .avgRating(u.getAvgRating())
                .totalTrips(u.getTotalTrips())
                .stripeConnected(u.getStripeAccountId() != null)
                .createdAt(u.getCreatedAt())
                .build();
    }
}
