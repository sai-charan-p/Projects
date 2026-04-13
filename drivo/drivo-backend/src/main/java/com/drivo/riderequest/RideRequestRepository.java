package com.drivo.riderequest;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface RideRequestRepository extends JpaRepository<RideRequest, Long> {
    List<RideRequest> findByPassengerIdOrderByCreatedAtDesc(Long passengerId);

    @Query("SELECT r FROM RideRequest r WHERE r.status = 'OPEN' AND r.requestedDate >= :today ORDER BY r.requestedDate ASC")
    List<RideRequest> findAllOpen(@Param("today") LocalDate today);

    @Query("SELECT r FROM RideRequest r WHERE r.status = 'OPEN' AND r.requestedDate >= :today AND ABS(r.originLat - :dLat) < :delta AND ABS(r.originLng - :dLng) < :delta ORDER BY r.requestedDate ASC")
    List<RideRequest> findNearbyOpen(@Param("dLat") double dLat, @Param("dLng") double dLng, @Param("delta") double delta, @Param("today") LocalDate today);
}
