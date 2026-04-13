package com.drivo.package_delivery;
import com.drivo.dto.request.CreatePackageRequest;
import com.drivo.dto.response.PackageResponse;
import com.drivo.exception.*;
import com.drivo.user.User;
import com.drivo.util.GeoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service @RequiredArgsConstructor
public class PackageService {
    private final PackageRepository repo;

    @Transactional
    public PackageResponse create(CreatePackageRequest req, User sender) {
        double dist = GeoUtils.distanceMiles(req.getOriginLat().doubleValue(), req.getOriginLng().doubleValue(),
                req.getDestinationLat().doubleValue(), req.getDestinationLng().doubleValue());
        Package pkg = Package.builder()
                .sender(sender)
                .originCity(req.getOriginCity()).originLat(req.getOriginLat()).originLng(req.getOriginLng())
                .destinationCity(req.getDestinationCity()).destinationLat(req.getDestinationLat()).destinationLng(req.getDestinationLng())
                .sizeCategory(req.getSizeCategory()).weightKg(req.getWeightKg())
                .fragile(req.isFragile()).urgent(req.isUrgent())
                .deadlineDate(req.getDeadlineDate()).offeredPrice(req.getOfferedPrice()).notes(req.getNotes())
                .distanceMiles(BigDecimal.valueOf(dist).setScale(2, RoundingMode.HALF_UP))
                .status(Package.PackageStatus.OPEN).build();
        return PackageResponse.from(repo.save(pkg));
    }

    public List<PackageResponse> browseOpen(String size) {
        if (size != null && !size.isBlank()) {
            Package.SizeCategory cat;
            try { cat = Package.SizeCategory.valueOf(size.toUpperCase()); }
            catch (IllegalArgumentException e) { throw new BadRequestException("Invalid size: " + size); }
            return repo.findByStatusAndSizeCategoryOrderByCreatedAtDesc(Package.PackageStatus.OPEN, cat)
                    .stream().map(PackageResponse::from).toList();
        }
        return repo.findByStatusOrderByCreatedAtDesc(Package.PackageStatus.OPEN)
                .stream().map(PackageResponse::from).toList();
    }

    public List<PackageResponse> browseOnRoute(double oLat, double oLng, double dLat, double dLng) {
        double routeDist = GeoUtils.haversine(oLat, oLng, dLat, dLng);
        double delta = Math.max(routeDist / 69.0, 2.0);
        return repo.findOnRoute(oLat, dLat, delta).stream()
                .filter(p -> GeoUtils.isOnRoute(oLat, oLng, dLat, dLng,
                        p.getOriginLat().doubleValue(), p.getOriginLng().doubleValue()) &&
                             GeoUtils.isOnRoute(oLat, oLng, dLat, dLng,
                        p.getDestinationLat().doubleValue(), p.getDestinationLng().doubleValue()))
                .map(PackageResponse::from).toList();
    }

    public List<PackageResponse> mySent(Long senderId) {
        return repo.findBySenderIdOrderByCreatedAtDesc(senderId).stream().map(PackageResponse::from).toList();
    }

    @Transactional
    public PackageResponse accept(Long id, User driver) {
        Package pkg = repo.findById(id).orElseThrow(() -> new NotFoundException("Package not found"));
        if (pkg.getStatus() != Package.PackageStatus.OPEN) throw new BadRequestException("Package not available");
        pkg.setStatus(Package.PackageStatus.ACCEPTED);
        pkg.setAcceptedDriver(driver);
        return PackageResponse.from(repo.save(pkg));
    }

    @Transactional
    public PackageResponse markDelivered(Long id, User driver) {
        Package pkg = repo.findById(id).orElseThrow(() -> new NotFoundException("Package not found"));
        if (pkg.getAcceptedDriver() == null || !pkg.getAcceptedDriver().getId().equals(driver.getId()))
            throw new ForbiddenException("Not your delivery");
        pkg.setStatus(Package.PackageStatus.DELIVERED);
        return PackageResponse.from(repo.save(pkg));
    }

    @Transactional
    public PackageResponse cancel(Long id, User sender) {
        Package pkg = repo.findById(id).orElseThrow(() -> new NotFoundException("Package not found"));
        if (!pkg.getSender().getId().equals(sender.getId())) throw new ForbiddenException("Not your package");
        if (pkg.getStatus() == Package.PackageStatus.IN_TRANSIT) throw new BadRequestException("In transit");
        pkg.setStatus(Package.PackageStatus.CANCELLED);
        return PackageResponse.from(repo.save(pkg));
    }
}
