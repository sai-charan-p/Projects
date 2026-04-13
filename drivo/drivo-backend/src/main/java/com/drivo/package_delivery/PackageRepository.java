package com.drivo.package_delivery;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PackageRepository extends JpaRepository<Package, Long> {
    List<Package> findBySenderIdOrderByCreatedAtDesc(Long senderId);
    List<Package> findByStatusOrderByCreatedAtDesc(Package.PackageStatus status);
    List<Package> findByStatusAndSizeCategoryOrderByCreatedAtDesc(Package.PackageStatus status, Package.SizeCategory size);

    @Query("SELECT p FROM Package p WHERE p.status = 'OPEN' AND ABS(p.originLat - :oLat) < :delta AND ABS(p.destinationLat - :dLat) < :delta ORDER BY p.urgent DESC, p.deadlineDate ASC NULLS LAST")
    List<Package> findOnRoute(@Param("oLat") double oLat, @Param("dLat") double dLat, @Param("delta") double delta);
}
