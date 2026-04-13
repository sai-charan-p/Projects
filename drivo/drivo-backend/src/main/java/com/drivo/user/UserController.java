package com.drivo.user;

import com.drivo.dto.response.ApiResponse;
import com.drivo.dto.response.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/v1/users")
@RequiredArgsConstructor
@Tag(name = "Users")
@SecurityRequirement(name = "bearerAuth")
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    @Operation(summary = "Get current user profile")
    public ResponseEntity<ApiResponse<UserResponse>> getMe(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.success(userService.getMe(user.getId())));
    }

    @PutMapping("/me")
    @Operation(summary = "Update current user profile")
    public ResponseEntity<ApiResponse<UserResponse>> updateMe(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody UpdateUserRequest req) {
        return ResponseEntity.ok(ApiResponse.success(userService.updateMe(user.getId(), req)));
    }

    @PostMapping("/me/connect-stripe")
    @Operation(summary = "Start Stripe Connect onboarding for drivers")
    public ResponseEntity<ApiResponse<Map<String, String>>> connectStripe(
            @AuthenticationPrincipal User user) {
        String url = userService.connectStripe(user.getId());
        return ResponseEntity.ok(ApiResponse.success(Map.of("onboardingUrl", url)));
    }
}
