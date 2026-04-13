package com.drivo.user;

import com.drivo.dto.response.UserResponse;
import com.drivo.exception.NotFoundException;
import com.drivo.payment.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PaymentService paymentService;

    public UserResponse getMe(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse updateMe(Long userId, UpdateUserRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));
        if (req.getName()  != null) user.setName(req.getName());
        if (req.getPhone() != null) user.setPhone(req.getPhone());
        if (req.getProfilePhotoUrl() != null) user.setProfilePhotoUrl(req.getProfilePhotoUrl());
        return UserResponse.from(userRepository.save(user));
    }

    /** Start Stripe Connect Express onboarding — returns redirect URL */
    public String connectStripe(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));
        return paymentService.createConnectOnboardingUrl(user);
    }

    /** Called by Stripe redirect after driver completes onboarding */
    @Transactional
    public void saveStripeAccountId(Long userId, String accountId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));
        user.setStripeAccountId(accountId);
        userRepository.save(user);
    }
}
