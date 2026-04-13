package com.drivo.payment;

import com.drivo.bid.Bid;
import com.drivo.booking.Booking;
import com.drivo.booking.BookingRepository;
import com.drivo.exception.PaymentException;
import com.drivo.user.User;
import com.stripe.Stripe;
import com.stripe.exception.StripeException;
import com.stripe.model.*;
import com.stripe.param.*;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final BookingRepository bookingRepository;

    @Value("${stripe.secret-key}")
    private String stripeSecretKey;

    @Value("${stripe.platform-fee-percent}")
    private int platformFeePercent;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @PostConstruct
    public void init() {
        Stripe.apiKey = stripeSecretKey;
    }

    /**
     * Create a Stripe Connect onboarding URL so a driver can link their bank account.
     */
    public String createConnectOnboardingUrl(User driver) {
        try {
            AccountCreateParams params = AccountCreateParams.builder()
                    .setType(AccountCreateParams.Type.EXPRESS)
                    .setEmail(driver.getEmail())
                    .setCapabilities(AccountCreateParams.Capabilities.builder()
                            .setTransfers(AccountCreateParams.Capabilities.Transfers.builder()
                                    .setRequested(true).build())
                            .build())
                    .build();

            Account account = Account.create(params);

            AccountLinkCreateParams linkParams = AccountLinkCreateParams.builder()
                    .setAccount(account.getId())
                    .setRefreshUrl(frontendUrl + "/stripe/reauth")
                    .setReturnUrl(frontendUrl  + "/stripe/return?accountId=" + account.getId())
                    .setType(AccountLinkCreateParams.Type.ACCOUNT_ONBOARDING)
                    .build();

            return AccountLink.create(linkParams).getUrl();
        } catch (StripeException e) {
            log.error("Stripe Connect error: {}", e.getMessage());
            throw new PaymentException("Could not start Stripe onboarding: " + e.getMessage());
        }
    }

    /**
     * Create a PaymentIntent when a driver accepts a bid.
     * Funds are held (not captured) until the ride completes.
     */
    public String createPaymentIntent(User passenger, User driver, BigDecimal totalAmount) {
        if (driver.getStripeAccountId() == null)
            throw new PaymentException("Driver has not connected a payment account");

        long amountCents      = totalAmount.multiply(BigDecimal.valueOf(100)).longValue();
        long feeCents         = BigDecimal.valueOf(amountCents)
                .multiply(BigDecimal.valueOf(platformFeePercent))
                .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP)
                .longValue();

        try {
            PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                    .setAmount(amountCents)
                    .setCurrency("usd")
                    .setCaptureMethod(PaymentIntentCreateParams.CaptureMethod.MANUAL) // hold funds
                    .setApplicationFeeAmount(feeCents)
                    .setTransferData(PaymentIntentCreateParams.TransferData.builder()
                            .setDestination(driver.getStripeAccountId())
                            .build())
                    .build();

            PaymentIntent intent = PaymentIntent.create(params);
            return intent.getId();
        } catch (StripeException e) {
            log.error("Stripe PaymentIntent error: {}", e.getMessage());
            throw new PaymentException("Payment processing failed: " + e.getMessage());
        }
    }

    /**
     * Build a Booking from an accepted bid.
     */
    @Transactional
    public Booking createBooking(Bid bid, BigDecimal total) {
        long feeCents    = total.multiply(BigDecimal.valueOf(platformFeePercent))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP).longValue();
        BigDecimal fee   = BigDecimal.valueOf(feeCents).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal driver= total.subtract(fee).setScale(2, RoundingMode.HALF_UP);

        Booking booking = Booking.builder()
                .ride(bid.getRide())
                .passenger(bid.getPassenger())
                .bid(bid)
                .agreedRate(bid.getBidRate())
                .distanceMiles(bid.getDistanceMiles())
                .totalAmount(total)
                .platformFee(fee)
                .driverAmount(driver)
                .paymentStatus(Booking.PaymentStatus.AUTHORIZED)
                .stripePaymentIntentId(bid.getStripePaymentIntentId())
                .build();

        return bookingRepository.save(booking);
    }

    /**
     * Capture the held PaymentIntent when a ride completes.
     * Stripe automatically transfers driver's portion.
     */
    @Transactional
    public void captureAndTransfer(Booking booking) {
        try {
            PaymentIntent intent = PaymentIntent.retrieve(booking.getStripePaymentIntentId());
            intent.capture();
            booking.setPaymentStatus(Booking.PaymentStatus.CAPTURED);
            log.info("Captured payment {} for booking {}", intent.getId(), booking.getId());
        } catch (StripeException e) {
            log.error("Capture failed: {}", e.getMessage());
            throw new PaymentException("Payment capture failed: " + e.getMessage());
        }
    }

    /**
     * Full refund to passenger.
     */
    @Transactional
    public void refund(Booking booking) {
        try {
            RefundCreateParams params = RefundCreateParams.builder()
                    .setPaymentIntent(booking.getStripePaymentIntentId())
                    .build();
            Refund.create(params);
            booking.setPaymentStatus(Booking.PaymentStatus.REFUNDED);
        } catch (StripeException e) {
            log.error("Refund failed: {}", e.getMessage());
            throw new PaymentException("Refund failed: " + e.getMessage());
        }
    }
}
