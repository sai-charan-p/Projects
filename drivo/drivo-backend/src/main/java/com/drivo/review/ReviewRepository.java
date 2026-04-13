package com.drivo.review;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByRevieweeIdOrderByCreatedAtDesc(Long revieweeId);
    boolean existsByBookingIdAndReviewerId(Long bookingId, Long reviewerId);
}
