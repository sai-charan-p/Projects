package com.drivo;

import com.drivo.dto.request.CreateRideRequest;
import com.drivo.dto.response.RideResponse;
import com.drivo.exception.ForbiddenException;
import com.drivo.exception.NotFoundException;
import com.drivo.ride.Ride;
import com.drivo.ride.RideRepository;
import com.drivo.ride.RideService;
import com.drivo.user.User;
import com.drivo.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RideServiceTest {

    @Mock RideRepository rideRepository;
    @Mock UserRepository userRepository;

    @InjectMocks RideService rideService;

    @Test
    void create_ride_success() {
        User driver = User.builder().name("Bob").email("bob@test.com")
                .role(User.Role.DRIVER).build();
        ReflectionTestUtils.setField(driver, "id", 1L);

        when(userRepository.findById(1L)).thenReturn(Optional.of(driver));
        when(rideRepository.save(any())).thenAnswer(i -> {
            Ride r = i.getArgument(0);
            ReflectionTestUtils.setField(r, "id", 10L);
            return r;
        });

        CreateRideRequest req = new CreateRideRequest();
        req.setOriginCity("Chicago, IL");
        req.setOriginLat(BigDecimal.valueOf(41.8781));
        req.setOriginLng(BigDecimal.valueOf(-87.6298));
        req.setDestinationCity("Detroit, MI");
        req.setDestinationLat(BigDecimal.valueOf(42.3314));
        req.setDestinationLng(BigDecimal.valueOf(-83.0458));
        req.setVehicleType(Ride.VehicleType.SEDAN);
        req.setSeatsAvailable(3);
        req.setRatePerMile(BigDecimal.valueOf(0.85));
        req.setDepartureTime(LocalDateTime.now().plusDays(1));

        RideResponse response = rideService.create(1L, req);

        assertThat(response.getId()).isEqualTo(10L);
        assertThat(response.getOriginCity()).isEqualTo("Chicago, IL");
        assertThat(response.getDistanceMiles()).isPositive();
    }

    @Test
    void cancel_ride_notOwner_throwsForbidden() {
        User driver = User.builder().build();
        ReflectionTestUtils.setField(driver, "id", 1L);

        Ride ride = Ride.builder().driver(driver).status(Ride.RideStatus.OPEN).build();
        ReflectionTestUtils.setField(ride, "id", 5L);

        when(rideRepository.findById(5L)).thenReturn(Optional.of(ride));

        // User 99 tries to cancel driver 1's ride
        assertThatThrownBy(() -> rideService.cancel(99L, 5L))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void getById_notFound_throwsNotFound() {
        when(rideRepository.findById(999L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> rideService.getById(999L))
                .isInstanceOf(NotFoundException.class);
    }
}
