package com.drivo.package_delivery;
import com.drivo.dto.request.CreatePackageRequest;
import com.drivo.dto.response.ApiResponse;
import com.drivo.dto.response.PackageResponse;
import com.drivo.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController @RequestMapping("/v1/packages") @RequiredArgsConstructor
public class PackageController {
    private final PackageService service;

    @PostMapping
    public ResponseEntity<PackageResponse> create(@Valid @RequestBody CreatePackageRequest req, @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(service.create(req, user));
    }

    @GetMapping
    public ResponseEntity<List<PackageResponse>> browse(@RequestParam(required=false) String size) {
        return ResponseEntity.ok(service.browseOpen(size));
    }

    @GetMapping("/on-route")
    public ResponseEntity<List<PackageResponse>> onRoute(@RequestParam double oLat, @RequestParam double oLng,
            @RequestParam double dLat, @RequestParam double dLng) {
        return ResponseEntity.ok(service.browseOnRoute(oLat, oLng, dLat, dLng));
    }

    @GetMapping("/my")
    public ResponseEntity<List<PackageResponse>> my(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(service.mySent(user.getId()));
    }

    @PostMapping("/{id}/accept")
    public ResponseEntity<ApiResponse<PackageResponse>> accept(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.success(service.accept(id, user)));
    }

    @PostMapping("/{id}/deliver")
    public ResponseEntity<ApiResponse<PackageResponse>> deliver(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.success(service.markDelivered(id, user)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<PackageResponse>> cancel(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.success(service.cancel(id, user)));
    }
}
