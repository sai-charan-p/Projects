package com.drivo.riderequest;

import com.drivo.dto.request.CreateRideRequestRequest;
import com.drivo.dto.response.RideRequestResponse;
import com.drivo.exception.ForbiddenException;
import com.drivo.exception.NotFoundException;
import com.drivo.user.User;
import com.drivo.util.GeoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service @RequiredArgsConstructor
public class RideRequestService {
    private final RideRequestRepository repo;

    @Transactional
    public RideRequestResponse create(CreateRideRequestRequest req, User passenger) {
        double dist = GeoUtils.distanceMiles(req.getOriginLat().doubleValue(), req.getOriginLng().doubleValue(),
                req.getDestinationLat().doubleValue(), req.getDestinationLng().doubleValue());
        RideRequest rr = RideRequest.builder()
                .passenger(passenger)
                .originCity(req.getOriginCity()).originLat(req.getOriginLat()).originLng(req.getOriginLng())
                .destinationCity(req.getDestinationCity()).destinationLat(req.getDestinationLat()).destinationLng(req.getDestinationLng())
                .requestedDate(req.getRequestedDate()).requestedTime(req.getRequestedTime())
                .seatsNeeded(req.getSeatsNeeded()).offerRate(req.getOfferRate())
                .vehiclePreference(req.getVehiclePreference()).notes(req.getNotes())
                .distanceMiles(BigDecimal.valueOf(dist).setScale(2, RoundingMode.HALF_UP))
                .status(RideRequest.RequestStatus.OPEN).build();
        return RideRequestResponse.from(repo.save(rr));
    }

    public List<RideRequestResponse> browseAll() {
        return repo.findAllOpen(LocalDate.now()).stream().map(RideRequestResponse::from).toList();
    }

    public List<RideRequestResponse> browseNearby(double driverLat, double driverLng, double radiusMiles) {
        double delta = radiusMiles / 60.0;
        return repo.findNearbyOpen(driverLat, driverLng, delta, LocalDate.now()).stream()
                .filter(r -> GeoUtils.haversine(driverLat, driverLng,
                        r.getOriginLat().doubleValue(), r.getOriginLng().doubleValue()) <= radiusMiles)
                .map(RideRequestResponse::from).toList();
    }

    public List<RideRequestResponse> myRequests(Long passengerId) {
        return repo.findByPassengerIdOrderByCreatedAtDesc(passengerId).stream().map(RideRequestResponse::from).toList();
    }

    @Transactional
    public RideRequestResponse cancel(Long id, User requester) {
        RideRequest rr = repo.findById(id).orElseThrow(() -> new NotFoundException("Request not found"));
        if (!rr.getPassenger().getId().equals(requester.getId())) throw new ForbiddenException("Not your request");
        rr.setStatus(RideRequest.RequestStatus.CANCELLED);
        return RideRequestResponse.from(repo.save(rr));
    }
}
