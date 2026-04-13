package com.drivo.package_delivery;
import com.drivo.user.User;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;

@Entity @Table(name="packages")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Package {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;

    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="sender_id",nullable=false)
    private User sender;

    @Column(name="origin_city",nullable=false,length=100)      private String originCity;
    @Column(name="origin_lat",nullable=false,precision=9,scale=6) private BigDecimal originLat;
    @Column(name="origin_lng",nullable=false,precision=9,scale=6) private BigDecimal originLng;
    @Column(name="destination_city",nullable=false,length=100)  private String destinationCity;
    @Column(name="destination_lat",nullable=false,precision=9,scale=6) private BigDecimal destinationLat;
    @Column(name="destination_lng",nullable=false,precision=9,scale=6) private BigDecimal destinationLng;

    @Enumerated(EnumType.STRING) @Column(name="size_category",nullable=false)
    private SizeCategory sizeCategory;

    @Column(name="weight_kg",nullable=false,precision=7,scale=2) private BigDecimal weightKg;
    @Column(name="is_fragile",nullable=false) private boolean fragile;
    @Column(name="is_urgent",nullable=false)  private boolean urgent;
    @Column(name="deadline_date")             private LocalDate deadlineDate;
    @Column(name="offered_price",nullable=false,precision=10,scale=2) private BigDecimal offeredPrice;
    @Column(columnDefinition="TEXT")          private String notes;
    @Column(name="distance_miles",precision=8,scale=2) private BigDecimal distanceMiles;

    @Enumerated(EnumType.STRING) @Column(nullable=false)
    private PackageStatus status = PackageStatus.OPEN;

    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="accepted_driver_id")
    private User acceptedDriver;

    @Column(name="created_at",updatable=false) private LocalDateTime createdAt;
    @Column(name="updated_at")                 private LocalDateTime updatedAt;
    @PrePersist  protected void onCreate() { createdAt = updatedAt = LocalDateTime.now(); }
    @PreUpdate   protected void onUpdate() { updatedAt = LocalDateTime.now(); }

    public enum SizeCategory  { ENVELOPE, SMALL, MEDIUM, LARGE, PALLET }
    public enum PackageStatus { OPEN, ACCEPTED, IN_TRANSIT, DELIVERED, CANCELLED }
}
