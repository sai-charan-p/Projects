package com.drivo.booking;

import com.drivo.dto.response.ApiResponse;
import com.drivo.dto.response.BookingResponse;
import com.drivo.user.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/bookings")
@RequiredArgsConstructor
@Tag(name = "Bookings")
@SecurityRequirement(name = "bearerAuth")
public class BookingController {

    private final BookingService bookingService;

    @GetMapping("/{id}")
    @Operation(summary = "Get booking by ID")
    public ResponseEntity<ApiResponse<BookingResponse>> getById(
            @AuthenticationPrincipal User user,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(bookingService.getById(user.getId(), id)));
    }

    @GetMapping("/my")
    @Operation(summary = "Get current user's booking history")
    public ResponseEntity<ApiResponse<Page<BookingResponse>>> myBookings(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success(bookingService.myBookings(user.getId(), page, size)));
    }

    @PostMapping("/{id}/complete")
    @Operation(summary = "Driver marks ride complete — captures payment and pays out driver")
    public ResponseEntity<ApiResponse<BookingResponse>> complete(
            @AuthenticationPrincipal User user,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(bookingService.completeRide(user.getId(), id)));
    }

    @PostMapping("/{id}/refund")
    @Operation(summary = "Refund a booking")
    public ResponseEntity<ApiResponse<BookingResponse>> refund(
            @AuthenticationPrincipal User user,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(bookingService.refund(id)));
    }
}
