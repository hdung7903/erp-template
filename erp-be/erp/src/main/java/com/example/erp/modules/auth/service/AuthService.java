package com.example.erp.modules.auth.service;

import com.example.erp.modules.auth.dto.*;
import com.example.erp.modules.user.entity.User;
import com.example.erp.modules.user.repository.UserRepository;
import com.example.erp.shared.security.JwtTokenProvider;
import com.example.erp.shared.security.RedisTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Random;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final RedisTokenService redisTokenService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final MailService mailService;

    @Transactional
    public LoginResponse authenticateUser(LoginRequest loginRequest) {
        User user = userRepository.findByEmail(loginRequest.getEmail())
                .orElseThrow(() -> new RuntimeException("Tài khoản hoặc mật khẩu không chính xác"));

        if ("INACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new RuntimeException("Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Admin.");
        }

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(loginRequest.getEmail(), loginRequest.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);

        String accessToken = jwtTokenProvider.generateAccessToken(authentication);
        String refreshToken = jwtTokenProvider.generateRefreshToken(authentication);

        redisTokenService.saveRefreshToken(user.getId().toString(), refreshToken, jwtTokenProvider.getRefreshExpirationMs());

        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .userId(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole() != null ? user.getRole().getName() : "")
                .requirePasswordChange(user.getRequirePasswordChange())
                .build();
    }

    public LoginResponse refreshToken(TokenRefreshRequest request) {
        String requestRefreshToken = request.getRefreshToken();
        
        if (jwtTokenProvider.validateJwtToken(requestRefreshToken)) {
            String email = jwtTokenProvider.getUsernameFromJwtToken(requestRefreshToken);
            User user = userRepository.findByEmail(email).orElseThrow(() -> new RuntimeException("User not found"));
            
            if ("INACTIVE".equalsIgnoreCase(user.getStatus())) {
                throw new RuntimeException("Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Admin.");
            }
            
            String storedToken = redisTokenService.getRefreshToken(user.getId().toString());
            if (storedToken != null && storedToken.equals(requestRefreshToken)) {
                String newAccessToken = jwtTokenProvider.generateAccessTokenFromEmail(user.getEmail(), user.getId().toString());
                String newRefreshToken = jwtTokenProvider.generateRefreshTokenFromEmail(user.getEmail(), user.getId().toString());
                
                redisTokenService.saveRefreshToken(user.getId().toString(), newRefreshToken, jwtTokenProvider.getRefreshExpirationMs());
                
                return LoginResponse.builder()
                        .accessToken(newAccessToken)
                        .refreshToken(newRefreshToken)
                        .userId(user.getId())
                        .email(user.getEmail())
                        .fullName(user.getFullName())
                        .role(user.getRole() != null ? user.getRole().getName() : "")
                        .requirePasswordChange(user.getRequirePasswordChange())
                        .build();
            }
        }
        throw new RuntimeException("Refresh token was expired or invalid");
    }

    @Transactional
    public void changePassword(String userEmail, ChangePasswordRequest request) {
        User user = userRepository.findByEmail(userEmail).orElseThrow();
        
        if (!passwordEncoder.matches(request.getOldPassword(), user.getPasswordHash())) {
            throw new RuntimeException("Mật khẩu cũ không chính xác");
        }
        
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setRequirePasswordChange(false);
        userRepository.save(user);
    }
    
    @Transactional
    public void firstTimeChangePassword(String userEmail, FirstTimeChangePasswordRequest request) {
        User user = userRepository.findByEmail(userEmail).orElseThrow();
        if (!user.getRequirePasswordChange()) {
            throw new RuntimeException("Tài khoản này không cần đổi mật khẩu lần đầu");
        }
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setRequirePasswordChange(false);
        userRepository.save(user);
    }

    public void forgotPassword(ForgotPasswordRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Email không tồn tại trong hệ thống"));
                
        String otp = generateOtp();
        redisTokenService.saveOtp(user.getEmail(), otp, 5); // 5 minutes
        
        mailService.sendOtpEmail(user.getEmail(), user.getFullName(), otp, 5);
    }
    
    public String verifyOtp(VerifyOtpRequest request) {
        String storedOtp = redisTokenService.getOtp(request.getEmail());
        if (storedOtp != null && storedOtp.equals(request.getOtp())) {
            redisTokenService.deleteOtp(request.getEmail());
            String resetToken = UUID.randomUUID().toString();
            redisTokenService.saveResetToken(resetToken, request.getEmail(), 15); // 15 minutes
            return resetToken;
        }
        throw new RuntimeException("OTP không hợp lệ hoặc đã hết hạn");
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        String email = redisTokenService.getEmailByResetToken(request.getResetToken());
        if (email == null) {
            throw new RuntimeException("Reset token không hợp lệ hoặc đã hết hạn");
        }
        
        User user = userRepository.findByEmail(email).orElseThrow();
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setRequirePasswordChange(false);
        userRepository.save(user);
        
        redisTokenService.deleteResetToken(request.getResetToken());
    }

    private String generateOtp() {
        Random random = new Random();
        int otp = 100000 + random.nextInt(900000);
        return String.valueOf(otp);
    }
}
