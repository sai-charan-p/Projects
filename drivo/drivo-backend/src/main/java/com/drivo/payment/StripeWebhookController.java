package com.drivo.payment;

import com.drivo.booking.Booking;
import com.drivo.booking.BookingRepository;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import com.stripe.net.Webhook;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/payments")
@RequiredArgsConstructor
@Slf4j
public class StripeWebhookController {

    private final BookingRepository bookingRepository;

    @Value("${stripe.webhook-secret}")
    private String webhookSecret;

    /**
     * Stripe sends signed events here.
     * Register this URL in your Stripe Dashboard → Webhooks.
     */
    @PostMapping("/stripe-webhook")
    @Transactional
    public ResponseEntity<String> handleWebhook(
            @RequestBody String payload,
            @RequestHeader("Stripe-Signature") String sigHeader) {

        Event event;
        try {
            event = Webhook.constructEvent(payload, sigHeader, webhookSecret);
        } catch (SignatureVerificationException e) {
            log.warn("Invalid Stripe webhook signature");
            return ResponseEntity.badRequest().body("Invalid signature");
        }

        log.info("Stripe webhook: {}", event.getType());

        switch (event.getType()) {
            case "payment_intent.amount_capturable_updated" -> {
                // Funds authorized — already handled synchronously, but good to confirm
                PaymentIntent pi = (PaymentIntent) event.getDataObjectDeserializer()
                        .getObject().orElse(null);
                if (pi != null) updateBookingStatus(pi.getId(), Booking.PaymentStatus.AUTHORIZED);
            }
            case "payment_intent.succeeded" -> {
                PaymentIntent pi = (PaymentIntent) event.getDataObjectDeserializer()
                        .getObject().orElse(null);
                if (pi != null) updateBookingStatus(pi.getId(), Booking.PaymentStatus.CAPTURED);
            }
            case "payment_intent.payment_failed" -> {
                PaymentIntent pi = (PaymentIntent) event.getDataObjectDeserializer()
                        .getObject().orElse(null);
                if (pi != null) updateBookingStatus(pi.getId(), Booking.PaymentStatus.FAILED);
            }
            default -> log.debug("Unhandled event type: {}", event.getType());
        }

        return ResponseEntity.ok("OK");
    }

    private void updateBookingStatus(String paymentIntentId, Booking.PaymentStatus status) {
        bookingRepository.findByStripePaymentIntentId(paymentIntentId).ifPresent(booking -> {
            booking.setPaymentStatus(status);
            bookingRepository.save(booking);
            log.info("Updated booking {} status to {}", booking.getId(), status);
        });
    }
}
