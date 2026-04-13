package com.drivo.bid;

import com.drivo.booking.Booking;
import com.drivo.booking.BookingRepository;
import com.drivo.dto.request.PlaceBidRequest;
import com.drivo.dto.response.BidResponse;
import com.drivo.exception.BadRequestException;
import com.drivo.exception.ForbiddenException;
import com.drivo.exception.NotFoundException;
import com.drivo.payment.PaymentService;
import com.drivo.ride.Ride;
import com.drivo.ride.RideRepository;
import com.drivo.user.User;
import com.drivo.user.UserRepository;
import com.drivo.util.GeoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BidService {

    private final BidRepository      bidRepository;
    private final RideRepository     rideRepository;
    private final UserRepository     userRepository;
    private final BookingRepository  bookingRepository;
    private final PaymentService     paymentService;

    @Transactional
    public BidResponse placeBid(Long passengerId, Long rideId, PlaceBidRequest req) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new NotFoundException("Ride not found"));
        User passenger = userRepository.findById(passengerId)
                .orElseThrow(() -> new NotFoundException("User not found"));

        if (ride.getStatus() != Ride.RideStatus.OPEN)
            throw new BadRequestException("Ride is no longer accepting bids");
        if (ride.getDriver().getId().equals(passengerId))
            throw new BadRequestException("You cannot bid on your own ride");
        if (bidRepository.existsByRideIdAndPassengerIdAndStatus(rideId, passengerId, Bid.BidStatus.PENDING))
            throw new BadRequestException("You already have a pending bid on this ride");

        double dist = GeoUtils.haversine(
                req.getPickupLat().doubleValue(), req.getPickupLng().doubleValue(),
                req.getDropoffLat().doubleValue(), req.getDropoffLng().doubleValue());

        Bid bid = Bid.builder()
                .ride(ride)
                .passenger(passenger)
                .pickupCity(req.getPickupCity())
                .pickupLat(req.getPickupLat())
                .pickupLng(req.getPickupLng())
                .dropoffCity(req.getDropoffCity())
                .dropoffLat(req.getDropoffLat())
                .dropoffLng(req.getDropoffLng())
                .bidRate(req.getBidRate())
                .distanceMiles(BigDecimal.valueOf(dist).setScale(2, RoundingMode.HALF_UP))
                .message(req.getMessage())
                .status(Bid.BidStatus.PENDING)
                .build();

        return BidResponse.from(bidRepository.save(bid));
    }

    public List<BidResponse> getRideBids(Long driverId, Long rideId) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new NotFoundException("Ride not found"));
        if (!ride.getDriver().getId().equals(driverId))
            throw new ForbiddenException("You do not own this ride");
        return bidRepository.findByRideIdOrderByCreatedAtDesc(rideId)
                .stream().map(BidResponse::from).toList();
    }

    public List<BidResponse> myBids(Long passengerId) {
        return bidRepository.findByPassengerIdOrderByCreatedAtDesc(passengerId)
                .stream().map(BidResponse::from).toList();
    }

    @Transactional
    public Booking acceptBid(Long driverId, Long bidId) {
        Bid bid = findOrThrow(bidId);
        Ride ride = bid.getRide();

        if (!ride.getDriver().getId().equals(driverId))
            throw new ForbiddenException("You do not own this ride");
        if (bid.getStatus() != Bid.BidStatus.PENDING)
            throw new BadRequestException("Bid is no longer pending");
        if (ride.getSeatsAvailable() < 1)
            throw new BadRequestException("No seats available");

        // Create Stripe PaymentIntent (hold funds on passenger's card)
        BigDecimal total = bid.getBidRate()
                .multiply(bid.getDistanceMiles())
                .setScale(2, RoundingMode.HALF_UP);
        String paymentIntentId = paymentService.createPaymentIntent(
                bid.getPassenger(), ride.getDriver(), total);

        bid.setStatus(Bid.BidStatus.ACCEPTED);
        bid.setStripePaymentIntentId(paymentIntentId);
        bidRepository.save(bid);

        // Decrement seats
        ride.setSeatsAvailable(ride.getSeatsAvailable() - 1);
        if (ride.getSeatsAvailable() == 0) ride.setStatus(Ride.RideStatus.FULL);
        rideRepository.save(ride);

        // Create booking
        return paymentService.createBooking(bid, total);
    }

    @Transactional
    public void rejectBid(Long driverId, Long bidId) {
        Bid bid = findOrThrow(bidId);
        if (!bid.getRide().getDriver().getId().equals(driverId))
            throw new ForbiddenException("You do not own this ride");
        bid.setStatus(Bid.BidStatus.REJECTED);
        bidRepository.save(bid);
    }

    @Transactional
    public void withdrawBid(Long passengerId, Long bidId) {
        Bid bid = findOrThrow(bidId);
        if (!bid.getPassenger().getId().equals(passengerId))
            throw new ForbiddenException("This is not your bid");
        if (bid.getStatus() != Bid.BidStatus.PENDING)
            throw new BadRequestException("Only pending bids can be withdrawn");
        bid.setStatus(Bid.BidStatus.WITHDRAWN);
        bidRepository.save(bid);
    }

    private Bid findOrThrow(Long id) {
        return bidRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Bid not found"));
    }
}
