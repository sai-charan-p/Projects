package com.drivo.booking;

import com.drivo.dto.response.BookingResponse;
import com.drivo.exception.ForbiddenException;
import com.drivo.exception.NotFoundException;
import com.drivo.payment.PaymentService;
import com.drivo.ride.Ride;
import com.drivo.ride.RideRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final RideRepository    rideRepository;
    private final PaymentService    paymentService;

    public BookingResponse getById(Long userId, Long bookingId) {
        Booking booking = findOrThrow(bookingId);
        boolean isPassenger = booking.getPassenger().getId().equals(userId);
        boolean isDriver    = booking.getRide().getDriver().getId().equals(userId);
        if (!isPassenger && !isDriver)
            throw new ForbiddenException("Access denied");
        return BookingResponse.from(booking);
    }

    public Page<BookingResponse> myBookings(Long userId, int page, int size) {
        return bookingRepository.findByPassengerIdOrderByCreatedAtDesc(
                userId, PageRequest.of(page, size)).map(BookingResponse::from);
    }

    /** Driver calls this when the ride physically ends — triggers Stripe capture + payout */
    @Transactional
    public BookingResponse completeRide(Long driverId, Long bookingId) {
        Booking booking = findOrThrow(bookingId);
        if (!booking.getRide().getDriver().getId().equals(driverId))
            throw new ForbiddenException("You do not own this ride");
        if (booking.getPaymentStatus() != Booking.PaymentStatus.AUTHORIZED)
            throw new IllegalStateException("Payment is not in AUTHORIZED state");

        // Capture payment + transfer to driver
        paymentService.captureAndTransfer(booking);

        // Mark ride completed
        Ride ride = booking.getRide();
        ride.setStatus(Ride.RideStatus.COMPLETED);
        rideRepository.save(ride);

        return BookingResponse.from(bookingRepository.save(booking));
    }

    @Transactional
    public BookingResponse refund(Long bookingId) {
        Booking booking = findOrThrow(bookingId);
        paymentService.refund(booking);
        return BookingResponse.from(bookingRepository.save(booking));
    }

    Booking findOrThrow(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Booking not found"));
    }
}
