package com.drivo.booking;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    Page<Booking> findByPassengerIdOrderByCreatedAtDesc(Long passengerId, Pageable pageable);

    Page<Booking> findByRideDriverIdOrderByCreatedAtDesc(Long driverId, Pageable pageable);

    Optional<Booking> findByStripePaymentIntentId(String paymentIntentId);
}
