package com.drivo.riderequest;

import com.drivo.dto.request.CreateRideRequestRequest;
import com.drivo.dto.response.ApiResponse;
import com.drivo.dto.response.RideRequestResponse;
import com.drivo.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController @RequestMapping("/v1/ride-requests") @RequiredArgsConstructor
public class RideRequestController {
    private final RideRequestService service;

    @PostMapping
    public ResponseEntity<RideRequestResponse> create(@Valid @RequestBody CreateRideRequestRequest req, @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(service.create(req, user));
    }

    @GetMapping("/browse")
    public ResponseEntity<List<RideRequestResponse>> browse(
            @RequestParam(required=false) Double driverLat,
            @RequestParam(required=false) Double driverLng,
            @RequestParam(defaultValue="80") double radius) {
        if (driverLat != null && driverLng != null)
            return ResponseEntity.ok(service.browseNearby(driverLat, driverLng, radius));
        return ResponseEntity.ok(service.browseAll());
    }

    @GetMapping("/my")
    public ResponseEntity<List<RideRequestResponse>> my(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(service.myRequests(user.getId()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<RideRequestResponse>> cancel(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.success(service.cancel(id, user)));
    }
}
