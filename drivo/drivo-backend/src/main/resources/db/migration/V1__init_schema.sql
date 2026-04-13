-- RouteShare V1 Schema
-- Run automatically by Flyway on startup

CREATE TABLE IF NOT EXISTS users (
    id                  BIGINT          NOT NULL AUTO_INCREMENT,
    name                VARCHAR(100)    NOT NULL,
    email               VARCHAR(150)    NOT NULL,
    phone               VARCHAR(20),
    password_hash       VARCHAR(255)    NOT NULL,
    role                ENUM('DRIVER','PASSENGER','BOTH') NOT NULL DEFAULT 'BOTH',
    stripe_account_id   VARCHAR(100),
    is_verified         BOOLEAN         NOT NULL DEFAULT FALSE,
    profile_photo_url   VARCHAR(255),
    avg_rating          DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    total_trips         INT             NOT NULL DEFAULT 0,
    created_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    user_id     BIGINT       NOT NULL,
    token_hash  VARCHAR(255) NOT NULL,
    expiry      DATETIME     NOT NULL,
    revoked     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_refresh_user (user_id),
    KEY idx_refresh_hash (token_hash),
    CONSTRAINT fk_refresh_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    user_id     BIGINT       NOT NULL,
    token_hash  VARCHAR(255) NOT NULL,
    expiry      DATETIME     NOT NULL,
    used        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_prt_user (user_id),
    CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rides (
    id                  BIGINT          NOT NULL AUTO_INCREMENT,
    driver_id           BIGINT          NOT NULL,
    origin_city         VARCHAR(100)    NOT NULL,
    origin_lat          DECIMAL(9,6),
    origin_lng          DECIMAL(9,6),
    destination_city    VARCHAR(100)    NOT NULL,
    destination_lat     DECIMAL(9,6),
    destination_lng     DECIMAL(9,6),
    vehicle_type        ENUM('SEDAN','MINI_SUV','LARGE_SUV','PICKUP','CARGO_VAN','MINIBUS') NOT NULL,
    seats_available     TINYINT         NOT NULL,
    seats_total         TINYINT         NOT NULL,
    rate_per_mile       DECIMAL(5,2)    NOT NULL,
    departure_time      DATETIME        NOT NULL,
    notes               TEXT,
    status              ENUM('OPEN','FULL','COMPLETED','CANCELLED') NOT NULL DEFAULT 'OPEN',
    distance_miles      DECIMAL(8,2),
    created_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_rides_driver (driver_id),
    KEY idx_rides_status (status),
    KEY idx_rides_departure (departure_time),
    KEY idx_rides_origin (origin_city),
    KEY idx_rides_dest (destination_city),
    CONSTRAINT fk_rides_driver FOREIGN KEY (driver_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bids (
    id                          BIGINT          NOT NULL AUTO_INCREMENT,
    ride_id                     BIGINT          NOT NULL,
    passenger_id                BIGINT          NOT NULL,
    pickup_city                 VARCHAR(100),
    pickup_lat                  DECIMAL(9,6),
    pickup_lng                  DECIMAL(9,6),
    dropoff_city                VARCHAR(100),
    dropoff_lat                 DECIMAL(9,6),
    dropoff_lng                 DECIMAL(9,6),
    bid_rate                    DECIMAL(5,2)    NOT NULL,
    distance_miles              DECIMAL(8,2),
    message                     TEXT,
    status                      ENUM('PENDING','ACCEPTED','REJECTED','WITHDRAWN') NOT NULL DEFAULT 'PENDING',
    stripe_payment_intent_id    VARCHAR(100),
    created_at                  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_bids_ride (ride_id),
    KEY idx_bids_passenger (passenger_id),
    KEY idx_bids_status (status),
    CONSTRAINT fk_bids_ride FOREIGN KEY (ride_id) REFERENCES rides(id),
    CONSTRAINT fk_bids_passenger FOREIGN KEY (passenger_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
    id                          BIGINT          NOT NULL AUTO_INCREMENT,
    ride_id                     BIGINT          NOT NULL,
    passenger_id                BIGINT          NOT NULL,
    bid_id                      BIGINT          NOT NULL,
    agreed_rate                 DECIMAL(5,2)    NOT NULL,
    distance_miles              DECIMAL(8,2)    NOT NULL,
    total_amount                DECIMAL(10,2)   NOT NULL,
    platform_fee                DECIMAL(10,2)   NOT NULL,
    driver_amount               DECIMAL(10,2)   NOT NULL,
    payment_status              ENUM('PENDING','AUTHORIZED','CAPTURED','REFUNDED','FAILED') NOT NULL DEFAULT 'PENDING',
    stripe_payment_intent_id    VARCHAR(100),
    stripe_transfer_id          VARCHAR(100),
    created_at                  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_bookings_bid (bid_id),
    KEY idx_bookings_ride (ride_id),
    KEY idx_bookings_passenger (passenger_id),
    CONSTRAINT fk_bookings_ride FOREIGN KEY (ride_id) REFERENCES rides(id),
    CONSTRAINT fk_bookings_passenger FOREIGN KEY (passenger_id) REFERENCES users(id),
    CONSTRAINT fk_bookings_bid FOREIGN KEY (bid_id) REFERENCES bids(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reviews (
    id              BIGINT      NOT NULL AUTO_INCREMENT,
    booking_id      BIGINT      NOT NULL,
    reviewer_id     BIGINT      NOT NULL,
    reviewee_id     BIGINT      NOT NULL,
    rating          TINYINT     NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment         TEXT,
    created_at      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_reviews_booking_reviewer (booking_id, reviewer_id),
    KEY idx_reviews_reviewee (reviewee_id),
    CONSTRAINT fk_reviews_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
    CONSTRAINT fk_reviews_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id),
    CONSTRAINT fk_reviews_reviewee FOREIGN KEY (reviewee_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
