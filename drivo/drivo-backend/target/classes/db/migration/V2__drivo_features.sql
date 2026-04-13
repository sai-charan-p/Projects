-- Drivo V2: Ride Requests + Package Delivery
-- Non-destructive — only adds new tables

-- Rename schema label in future references
-- (existing tables rides/bids/bookings/reviews/users remain unchanged)

-- ── Ride Requests ──────────────────────────────────────────────
-- Passengers post ride requests; drivers browse and accept
CREATE TABLE IF NOT EXISTS ride_requests (
    id                  BIGINT          NOT NULL AUTO_INCREMENT,
    passenger_id        BIGINT          NOT NULL,
    origin_city         VARCHAR(100)    NOT NULL,
    origin_lat          DECIMAL(9,6)    NOT NULL,
    origin_lng          DECIMAL(9,6)    NOT NULL,
    destination_city    VARCHAR(100)    NOT NULL,
    destination_lat     DECIMAL(9,6)    NOT NULL,
    destination_lng     DECIMAL(9,6)    NOT NULL,
    requested_date      DATE            NOT NULL,
    requested_time      TIME            NOT NULL,
    seats_needed        TINYINT         NOT NULL DEFAULT 1,
    offer_rate          DECIMAL(5,2)    NOT NULL,
    vehicle_preference  ENUM('SEDAN','MINI_SUV','LARGE_SUV','PICKUP','CARGO_VAN','MINIBUS'),
    notes               TEXT,
    distance_miles      DECIMAL(8,2),
    status              ENUM('OPEN','ACCEPTED','EXPIRED','CANCELLED') NOT NULL DEFAULT 'OPEN',
    accepted_ride_id    BIGINT,
    created_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_rr_passenger    (passenger_id),
    KEY idx_rr_status       (status),
    KEY idx_rr_date         (requested_date),
    KEY idx_rr_origin       (origin_city),
    KEY idx_rr_dest         (destination_city),
    CONSTRAINT fk_rr_passenger FOREIGN KEY (passenger_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Packages ───────────────────────────────────────────────────
-- Senders post packages; drivers accept for delivery
CREATE TABLE IF NOT EXISTS packages (
    id                  BIGINT          NOT NULL AUTO_INCREMENT,
    sender_id           BIGINT          NOT NULL,
    origin_city         VARCHAR(100)    NOT NULL,
    origin_lat          DECIMAL(9,6)    NOT NULL,
    origin_lng          DECIMAL(9,6)    NOT NULL,
    destination_city    VARCHAR(100)    NOT NULL,
    destination_lat     DECIMAL(9,6)    NOT NULL,
    destination_lng     DECIMAL(9,6)    NOT NULL,
    size_category       ENUM('ENVELOPE','SMALL','MEDIUM','LARGE','PALLET') NOT NULL,
    weight_kg           DECIMAL(7,2)    NOT NULL,
    is_fragile          BOOLEAN         NOT NULL DEFAULT FALSE,
    is_urgent           BOOLEAN         NOT NULL DEFAULT FALSE,
    deadline_date       DATE,
    offered_price       DECIMAL(10,2)   NOT NULL,
    notes               TEXT,
    distance_miles      DECIMAL(8,2),
    status              ENUM('OPEN','ACCEPTED','IN_TRANSIT','DELIVERED','CANCELLED') NOT NULL DEFAULT 'OPEN',
    accepted_driver_id  BIGINT,
    accepted_ride_id    BIGINT,
    created_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_pkg_sender      (sender_id),
    KEY idx_pkg_status      (status),
    KEY idx_pkg_origin      (origin_city),
    KEY idx_pkg_dest        (destination_city),
    KEY idx_pkg_deadline    (deadline_date),
    CONSTRAINT fk_pkg_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
