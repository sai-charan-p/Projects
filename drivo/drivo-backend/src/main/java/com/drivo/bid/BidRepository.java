package com.drivo.bid;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BidRepository extends JpaRepository<Bid, Long> {

    List<Bid> findByRideIdOrderByCreatedAtDesc(Long rideId);

    List<Bid> findByPassengerIdOrderByCreatedAtDesc(Long passengerId);

    Optional<Bid> findByRideIdAndPassengerIdAndStatus(Long rideId, Long passengerId, Bid.BidStatus status);

    boolean existsByRideIdAndPassengerIdAndStatus(Long rideId, Long passengerId, Bid.BidStatus status);
}
