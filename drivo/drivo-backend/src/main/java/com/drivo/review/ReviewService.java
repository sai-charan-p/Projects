package com.drivo.review;

import com.drivo.booking.Booking;
import com.drivo.booking.BookingRepository;
import com.drivo.dto.request.CreateReviewRequest;
import com.drivo.dto.response.ReviewResponse;
import com.drivo.exception.BadRequestException;
import com.drivo.exception.ForbiddenException;
import com.drivo.exception.NotFoundException;
import com.drivo.user.User;
import com.drivo.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository  reviewRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository    userRepository;

    public List<ReviewResponse> getReviews(Long revieweeId) {
        return reviewRepository.findByRevieweeIdOrderByCreatedAtDesc(revieweeId)
                .stream().map(ReviewResponse::from).toList();
    }

    @Transactional
    public ReviewResponse createReview(Long reviewerId, Long bookingId, CreateReviewRequest req) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new NotFoundException("Booking not found"));

        boolean isPassenger = booking.getPassenger().getId().equals(reviewerId);
        boolean isDriver    = booking.getRide().getDriver().getId().equals(reviewerId);
        if (!isPassenger && !isDriver)
            throw new ForbiddenException("You were not part of this booking");

        if (booking.getPaymentStatus() != Booking.PaymentStatus.CAPTURED)
            throw new BadRequestException("Ride must be completed before leaving a review");

        if (reviewRepository.existsByBookingIdAndReviewerId(bookingId, reviewerId))
            throw new BadRequestException("You have already reviewed this booking");

        // Who is being reviewed? Reviewer is the other party
        User reviewee = isPassenger
                ? booking.getRide().getDriver()
                : booking.getPassenger();

        Review review = Review.builder()
                .booking(booking)
                .reviewer(userRepository.getReferenceById(reviewerId))
                .reviewee(reviewee)
                .rating(req.getRating())
                .comment(req.getComment())
                .build();

        reviewRepository.save(review);
        recalculateRating(reviewee);

        return ReviewResponse.from(review);
    }

    private void recalculateRating(User user) {
        List<Review> reviews = reviewRepository.findByRevieweeIdOrderByCreatedAtDesc(user.getId());
        double avg = reviews.stream().mapToInt(Review::getRating).average().orElse(0);
        userRepository.updateStats(
                user.getId(),
                BigDecimal.valueOf(avg).setScale(2, RoundingMode.HALF_UP),
                reviews.size()
        );
    }
}
