package com.drivo.bid;

import com.drivo.booking.Booking;
import com.drivo.dto.request.PlaceBidRequest;
import com.drivo.dto.response.ApiResponse;
import com.drivo.dto.response.BidResponse;
import com.drivo.dto.response.BookingResponse;
import com.drivo.user.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Bids")
@SecurityRequirement(name = "bearerAuth")
public class BidController {

    private final BidService bidService;

    @PostMapping("/v1/rides/{rideId}/bids")
    @Operation(summary = "Passenger places a bid on a ride")
    public ResponseEntity<ApiResponse<BidResponse>> placeBid(
            @AuthenticationPrincipal User user,
            @PathVariable Long rideId,
            @Valid @RequestBody PlaceBidRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(bidService.placeBid(user.getId(), rideId, req)));
    }

    @GetMapping("/v1/rides/{rideId}/bids")
    @Operation(summary = "Driver views all bids on their ride")
    public ResponseEntity<ApiResponse<List<BidResponse>>> getRideBids(
            @AuthenticationPrincipal User user,
            @PathVariable Long rideId) {
        return ResponseEntity.ok(ApiResponse.success(bidService.getRideBids(user.getId(), rideId)));
    }

    @GetMapping("/v1/bids/my")
    @Operation(summary = "Passenger views their own bids")
    public ResponseEntity<ApiResponse<List<BidResponse>>> myBids(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.success(bidService.myBids(user.getId())));
    }

    @PutMapping("/v1/bids/{id}/accept")
    @Operation(summary = "Driver accepts a bid — creates booking and charges passenger")
    public ResponseEntity<ApiResponse<BookingResponse>> acceptBid(
            @AuthenticationPrincipal User user,
            @PathVariable Long id) {
        Booking booking = bidService.acceptBid(user.getId(), id);
        return ResponseEntity.ok(ApiResponse.success(BookingResponse.from(booking)));
    }

    @PutMapping("/v1/bids/{id}/reject")
    @Operation(summary = "Driver rejects a bid")
    public ResponseEntity<ApiResponse<Void>> rejectBid(
            @AuthenticationPrincipal User user,
            @PathVariable Long id) {
        bidService.rejectBid(user.getId(), id);
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    @DeleteMapping("/v1/bids/{id}")
    @Operation(summary = "Passenger withdraws their bid")
    public ResponseEntity<ApiResponse<Void>> withdrawBid(
            @AuthenticationPrincipal User user,
            @PathVariable Long id) {
        bidService.withdrawBid(user.getId(), id);
        return ResponseEntity.ok(ApiResponse.success(null));
    }
}
