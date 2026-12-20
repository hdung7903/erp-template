package com.hdung7903.erp.modules.auth.service;

import com.hdung7903.erp.modules.auth.dto.ForgotPasswordRequest;
import com.hdung7903.erp.modules.auth.dto.VerifyOtpRequest;
import com.hdung7903.erp.modules.setting.service.SystemConfigService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import com.hdung7903.erp.shared.security.JwtTokenProvider;
import com.hdung7903.erp.shared.security.RedisTokenService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServicePasswordRecoveryTest {

    @Mock private AuthenticationManager authenticationManager;
    @Mock private JwtTokenProvider jwtTokenProvider;
    @Mock private RedisTokenService redisTokenService;
    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private MailService mailService;
    @Mock private SystemConfigService systemConfigService;

    @InjectMocks private AuthService authService;

    private static ForgotPasswordRequest forgot(String email) {
        ForgotPasswordRequest r = new ForgotPasswordRequest();
        r.setEmail(email);
        return r;
    }

    private static VerifyOtpRequest otpRequest(String email, String otp) {
        VerifyOtpRequest r = new VerifyOtpRequest();
        r.setEmail(email);
        r.setOtp(otp);
        return r;
    }

    @Test
    void forgotPassword_unknownEmail_completesSilently_noEnumeration() {
        when(redisTokenService.tryAcquireOtpRequestSlot(eq("ghost@hdung7903.id.vn"), anyLong())).thenReturn(true);
        when(userRepository.findByEmail("ghost@hdung7903.id.vn")).thenReturn(Optional.empty());

        authService.forgotPassword(forgot("ghost@hdung7903.id.vn"));

        verify(mailService, never()).sendOtpEmail(any(), any(), any(), anyInt());
        verify(redisTokenService, never()).saveOtp(any(), any(), anyLong());
    }

    @Test
    void forgotPassword_knownEmail_sendsSixDigitOtp() {
        User user = User.builder().id(UUID.randomUUID()).email("dev@hdung7903.id.vn").fullName("Dev").status("ACTIVE").build();
        when(redisTokenService.tryAcquireOtpRequestSlot(eq("dev@hdung7903.id.vn"), anyLong())).thenReturn(true);
        when(userRepository.findByEmail("dev@hdung7903.id.vn")).thenReturn(Optional.of(user));

        authService.forgotPassword(forgot("Dev@hdung7903.id.vn "));

        verify(redisTokenService).saveOtp(eq("dev@hdung7903.id.vn"), argThat(otp -> otp.matches("\\d{6}")), anyLong());
        verify(mailService).sendOtpEmail(eq("dev@hdung7903.id.vn"), eq("Dev"), anyString(), anyInt());
    }

    @Test
    void forgotPassword_withinCooldown_isRejected() {
        when(redisTokenService.tryAcquireOtpRequestSlot(eq("dev@hdung7903.id.vn"), anyLong())).thenReturn(false);

        assertThatThrownBy(() -> authService.forgotPassword(forgot("dev@hdung7903.id.vn")))
                .isInstanceOf(IllegalArgumentException.class);
        verifyNoInteractions(mailService);
    }

    @Test
    void verifyOtp_correct_returnsResetTokenAndConsumesOtp() {
        when(redisTokenService.getOtp("dev@hdung7903.id.vn")).thenReturn("123456");

        String token = authService.verifyOtp(otpRequest("dev@hdung7903.id.vn", "123456"));

        assertThat(token).isNotBlank();
        verify(redisTokenService).deleteOtp("dev@hdung7903.id.vn");
        verify(redisTokenService).saveResetToken(eq(token), eq("dev@hdung7903.id.vn"), anyLong());
    }

    @Test
    void verifyOtp_wrongCode_countsAttempts_andInvalidatesAfterLimit() {
        when(redisTokenService.getOtp("dev@hdung7903.id.vn")).thenReturn("123456");
        when(redisTokenService.incrementOtpAttempts(eq("dev@hdung7903.id.vn"), anyLong())).thenReturn(1L, 5L);

        assertThatThrownBy(() -> authService.verifyOtp(otpRequest("dev@hdung7903.id.vn", "000000")))
                .isInstanceOf(IllegalArgumentException.class);
        verify(redisTokenService, never()).deleteOtp(any());

        assertThatThrownBy(() -> authService.verifyOtp(otpRequest("dev@hdung7903.id.vn", "000000")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("quá");
        verify(redisTokenService).deleteOtp("dev@hdung7903.id.vn");
    }

    @Test
    void logout_revokesRefreshToken() {
        UUID id = UUID.randomUUID();
        when(userRepository.findByEmail("dev@hdung7903.id.vn"))
                .thenReturn(Optional.of(User.builder().id(id).email("dev@hdung7903.id.vn").build()));

        authService.logout("dev@hdung7903.id.vn");

        verify(redisTokenService).deleteRefreshToken(id.toString());
    }

    @Test
    void changePassword_revokesRefreshToken() {
        User user = User.builder().id(UUID.randomUUID()).email("dev@hdung7903.id.vn").passwordHash("old").build();
        when(userRepository.findByEmail("dev@hdung7903.id.vn")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("o", "old")).thenReturn(true);
        when(passwordEncoder.encode("n")).thenReturn("new");
        com.hdung7903.erp.modules.auth.dto.ChangePasswordRequest r = new com.hdung7903.erp.modules.auth.dto.ChangePasswordRequest();
        r.setOldPassword("o");
        r.setNewPassword("n");

        authService.changePassword("dev@hdung7903.id.vn", r);

        verify(redisTokenService).deleteRefreshToken(user.getId().toString());
    }

    @Test
    void firstTimeChangePassword_revokesRefreshToken() {
        User user = User.builder().id(UUID.randomUUID()).email("dev@hdung7903.id.vn").requirePasswordChange(true).build();
        when(userRepository.findByEmail("dev@hdung7903.id.vn")).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("n")).thenReturn("new");
        com.hdung7903.erp.modules.auth.dto.FirstTimeChangePasswordRequest r = new com.hdung7903.erp.modules.auth.dto.FirstTimeChangePasswordRequest();
        r.setNewPassword("n");

        authService.firstTimeChangePassword("dev@hdung7903.id.vn", r);

        verify(redisTokenService).deleteRefreshToken(user.getId().toString());
    }
}
