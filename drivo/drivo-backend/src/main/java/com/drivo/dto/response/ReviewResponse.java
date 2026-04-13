package com.drivo.dto.response;

import com.drivo.review.Review;
import lombok.*;
import java.time.LocalDateTime;

@Data @Builder
public class ReviewResponse {
    private Long          id;
    private Long          bookingId;
    private Long          reviewerId;
    private String        reviewerName;
    private Long          revieweeId;
    private int           rating;
    private String        comment;
    private LocalDateTime createdAt;

    public static ReviewResponse from(Review r) {
        return ReviewResponse.builder()
                .id(r.getId())
                .bookingId(r.getBooking().getId())
                .reviewerId(r.getReviewer().getId())
                .reviewerName(r.getReviewer().getName())
                .revieweeId(r.getReviewee().getId())
                .rating(r.getRating())
                .comment(r.getComment())
                .createdAt(r.getCreatedAt())
                .build();
    }
}
