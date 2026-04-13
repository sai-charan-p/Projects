package com.drivo.review;

import com.drivo.dto.request.CreateReviewRequest;
import com.drivo.dto.response.ApiResponse;
import com.drivo.dto.response.ReviewResponse;
import com.drivo.user.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Reviews")
public class ReviewController {

    private final ReviewService reviewService;

    @GetMapping("/v1/users/{userId}/reviews")
    @Operation(summary = "Get all reviews for a user (public)")
    public ResponseEntity<ApiResponse<List<ReviewResponse>>> getUserReviews(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success(reviewService.getReviews(userId)));
    }

    @PostMapping("/v1/bookings/{bookingId}/reviews")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Leave a review after a completed ride")
    public ResponseEntity<ApiResponse<ReviewResponse>> createReview(
            @AuthenticationPrincipal User user,
            @PathVariable Long bookingId,
            @Valid @RequestBody CreateReviewRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                ApiResponse.success(reviewService.createReview(user.getId(), bookingId, req)));
    }
}
