package com.drivo.ride;

import com.drivo.dto.request.CreateRideRequest;
import com.drivo.dto.response.RideResponse;
import com.drivo.exception.BadRequestException;
import com.drivo.exception.ForbiddenException;
import com.drivo.exception.NotFoundException;
import com.drivo.user.User;
import com.drivo.util.GeoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RideService {

    private final RideRepository rideRepo;

    // =====================================================
    // CREATE RIDE (used by controller)
    // =====================================================
    @Transactional
    public RideResponse postRide(CreateRideRequest req, User driver) {

        double dist = GeoUtils.distanceMiles(
                req.getOriginLat().doubleValue(),
                req.getOriginLng().doubleValue(),
                req.getDestinationLat().doubleValue(),
                req.getDestinationLng().doubleValue()
        );

        Ride ride = Ride.builder()
                .driver(driver)
                .originCity(req.getOriginCity())
                .originLat(req.getOriginLat())
                .originLng(req.getOriginLng())
                .destinationCity(req.getDestinationCity())
                .destinationLat(req.getDestinationLat())
                .destinationLng(req.getDestinationLng())
                .vehicleType(req.getVehicleType())
                .seatsAvailable(req.getSeatsAvailable())
                .seatsTotal(req.getSeatsAvailable())
                .ratePerMile(req.getRatePerMile())
                .departureTime(req.getDepartureTime())
                .notes(req.getNotes())
                .distanceMiles(
                        BigDecimal.valueOf(dist).setScale(2, RoundingMode.HALF_UP)
                )
                .status(Ride.RideStatus.OPEN)
                .build();

        return RideResponse.from(rideRepo.save(ride));
    }

    // =====================================================
    // METHODS REQUIRED BY RideServiceTest ✅
    // =====================================================

    /**
     * Test-compatible create method
     */
    @Transactional
    public RideResponse create(Long userId, CreateRideRequest request) {
        User driver = new User();
        driver.setId(userId);
        return postRide(request, driver);
    }

    /**
     * Test-compatible cancel method
     */
    @Transactional
    public RideResponse cancel(Long rideId, Long userId) {
        User driver = new User();
        driver.setId(userId);
        return cancelRide(rideId, driver);
    }

    /**
     * Test-compatible getById method
     */
    public RideResponse getById(Long rideId) {
        Ride ride = rideRepo.findById(rideId)
                .orElseThrow(() -> new NotFoundException("Ride not found"));
        return RideResponse.from(ride);
    }

    // =====================================================
    // SEARCH RIDES
    // =====================================================
    public List<RideResponse> search(
            String originCity,
            Double originLat,
            Double originLng,
            String destCity,
            Double destLat,
            Double destLng
    ) {

        return rideRepo.findByStatus(Ride.RideStatus.OPEN)
                .stream()
                .filter(ride -> {

                    if (ride.getOriginLat() == null || ride.getDestinationLat() == null)
                        return false;

                    double rOLat = ride.getOriginLat().doubleValue();
                    double rOLng = ride.getOriginLng().doubleValue();
                    double rDLat = ride.getDestinationLat().doubleValue();
                    double rDLng = ride.getDestinationLng().doubleValue();

                    boolean originOk =
                            originLat == null ||
                                    ride.getOriginCity().equalsIgnoreCase(originCity) ||
                                    GeoUtils.isOnRoute(rOLat, rOLng, rDLat, rDLng, originLat, originLng);

                    boolean destOk =
                            destLat == null ||
                                    ride.getDestinationCity().equalsIgnoreCase(destCity) ||
                                    GeoUtils.isOnRoute(rOLat, rOLng, rDLat, rDLng, destLat, destLng);

                    return originOk && destOk;
                })
                .map(RideResponse::from)
                .toList();
    }

    // =====================================================
    // UPDATE RIDE
    // =====================================================
    @Transactional
    public RideResponse updateRide(
            Long id,
            BigDecimal rate,
            Integer seats,
            String notes,
            LocalDateTime departure,
            User driver
    ) {

        Ride ride = rideRepo.findById(id)
                .orElseThrow(() -> new NotFoundException("Ride not found"));

        if (!ride.getDriver().getId().equals(driver.getId()))
            throw new ForbiddenException("Not your ride");

        if (ride.getStatus() != Ride.RideStatus.OPEN)
            throw new BadRequestException("Can only edit open rides");

        if (rate != null) ride.setRatePerMile(rate);
        if (seats != null) ride.setSeatsAvailable(seats);
        if (notes != null) ride.setNotes(notes);
        if (departure != null) ride.setDepartureTime(departure);

        return RideResponse.from(rideRepo.save(ride));
    }

    // =====================================================
    // DRIVER RIDES
    // =====================================================
    public List<RideResponse> myRides(Long driverId) {
        return rideRepo
                .findByDriverIdOrderByDepartureTimeDesc(driverId)
                .stream()
                .map(RideResponse::from)
                .toList();
    }

    // =====================================================
    // INTERNAL CANCEL LOGIC
    // =====================================================
    @Transactional
    public RideResponse cancelRide(Long id, User driver) {

        Ride ride = rideRepo.findById(id)
                .orElseThrow(() -> new NotFoundException("Ride not found"));

        if (!ride.getDriver().getId().equals(driver.getId()))
            throw new ForbiddenException("Not your ride");

        ride.setStatus(Ride.RideStatus.CANCELLED);

        return RideResponse.from(rideRepo.save(ride));
    }
}