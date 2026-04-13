package com.drivo.ride;
import com.drivo.dto.request.CreateRideRequest;
import com.drivo.dto.response.ApiResponse;
import com.drivo.dto.response.RideResponse;
import com.drivo.user.User;
import jakarta.validation.Valid;
import lombok.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@RestController @RequestMapping("/v1/rides") @RequiredArgsConstructor
public class RideController {
    private final RideService service;

    @PostMapping
    public ResponseEntity<RideResponse> post(@Valid @RequestBody CreateRideRequest req, @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(service.postRide(req, user));
    }

    @GetMapping("/search")
    public ResponseEntity<List<RideResponse>> search(
            @RequestParam(required=false) String originCity, @RequestParam(required=false) Double originLat, @RequestParam(required=false) Double originLng,
            @RequestParam(required=false) String destCity,   @RequestParam(required=false) Double destLat,   @RequestParam(required=false) Double destLng) {
        return ResponseEntity.ok(service.search(originCity, originLat, originLng, destCity, destLat, destLng));
    }

    @GetMapping("/my")
    public ResponseEntity<List<RideResponse>> my(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(service.myRides(user.getId()));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<RideResponse> update(@PathVariable Long id, @RequestBody UpdateRideRequest req, @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(service.updateRide(id, req.getRatePerMile(), req.getSeatsAvailable(), req.getNotes(), req.getDepartureTime(), user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<RideResponse>> cancel(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.success(service.cancelRide(id, user)));
    }

    @Data static class UpdateRideRequest {
        private BigDecimal ratePerMile;
        private Integer seatsAvailable;
        private String notes;
        private LocalDateTime departureTime;
    }
}
