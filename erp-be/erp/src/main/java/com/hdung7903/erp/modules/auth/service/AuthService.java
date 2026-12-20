package com.hdung7903.erp.modules.auth.service;

import com.hdung7903.erp.modules.auth.dto.*;
import com.hdung7903.erp.modules.setting.service.SystemConfigService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import com.hdung7903.erp.shared.security.JwtTokenProvider;
import com.hdung7903.erp.shared.security.RedisTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final long OTP_TTL_MINUTES = 5;
    private static final long RESET_TOKEN_TTL_MINUTES = 15;
    private static final long OTP_REQUEST_COOLDOWN_SECONDS = 60;
    private static final int MAX_OTP_ATTEMPTS = 5;

    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final RedisTokenService redisTokenService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final MailService mailService;
    private final SystemConfigService systemConfigService;

    @org.springframework.beans.factory.annotation.Value("${app.demo.lockdown:false}")
    private boolean demoLockdown;

    @Transactional
    public LoginResponse authenticateUser(LoginRequest loginRequest) {
        if (demoLockdown && !com.hdung7903.erp.shared.demo.DemoLockdown.isDemoAccount(loginRequest.getEmail())) {
            // Same generic error as a wrong password so lockdown does not reveal which accounts exist
            throw new org.springframework.security.authentication.BadCredentialsException("Tài khoản hoặc mật khẩu không chính xác");
        }
        User user = userRepository.findByEmail(loginRequest.getEmail())
                .orElseThrow(() -> new org.springframework.security.authentication.BadCredentialsException("Tài khoản hoặc mật khẩu không chính xác"));

        if ("INACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new IllegalArgumentException("Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Admin.");
        }

        // Maintenance mode: only ADMIN can sign in while the system is under maintenance
        String maintenanceMode = systemConfigService.getConfigValue("maintenance_mode");
        boolean isAdmin = user.getRole() != null && "ADMIN".equalsIgnoreCase(user.getRole().getName());
        if ("MAINTENANCE".equalsIgnoreCase(maintenanceMode) && !isAdmin) {
            throw new IllegalArgumentException("Hệ thống đang trong chế độ bảo trì. Vui lòng quay lại sau hoặc liên hệ Quản trị viên.");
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

    @Transactional(readOnly = true)
    public ProfileDto getProfile(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản"));
        return mapToProfileDto(user);
    }

    @Transactional
    public ProfileDto updateProfile(String email, UpdateProfileRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản"));

        if (request.getFullName() != null && !request.getFullName().trim().isEmpty()) {
            user.setFullName(request.getFullName().trim());
        }
        if (request.getPhoneNumber() != null) {
            user.setPhoneNumber(request.getPhoneNumber().trim());
        }
        if (request.getBankAccount() != null) {
            user.setBankAccount(request.getBankAccount().trim());
        }

        return mapToProfileDto(userRepository.save(user));
    }

    private ProfileDto mapToProfileDto(User user) {
        return ProfileDto.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phoneNumber(user.getPhoneNumber())
                .bankAccount(user.getBankAccount())
                .identityNumber(user.getIdentityNumber())
                .avatarUrl(user.getAvatarUrl())
                .joinDate(user.getJoinDate())
                .roleName(user.getRole() != null ? user.getRole().getName() : null)
                .departmentName(user.getDepartment() != null ? user.getDepartment().getName() : null)
                .levelName(user.getLevel() != null ? user.getLevel().getName() : null)
                .build();
    }

    public LoginResponse refreshToken(TokenRefreshRequest request) {
        String requestRefreshToken = request.getRefreshToken();
        
        if (jwtTokenProvider.validateRefreshToken(requestRefreshToken)) {
            String email = jwtTokenProvider.getUsernameFromJwtToken(requestRefreshToken);
            if (demoLockdown && !com.hdung7903.erp.shared.demo.DemoLockdown.isDemoAccount(email)) {
                throw new org.springframework.security.authentication.BadCredentialsException("Refresh token đã hết hạn hoặc không hợp lệ");
            }
            User user = userRepository.findByEmail(email).orElseThrow(() -> new IllegalArgumentException("User not found"));
            
            if ("INACTIVE".equalsIgnoreCase(user.getStatus())) {
                throw new IllegalArgumentException("Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Admin.");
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
        throw new org.springframework.security.authentication.BadCredentialsException("Refresh token đã hết hạn hoặc không hợp lệ");
    }

    @Transactional
    public void changePassword(String userEmail, ChangePasswordRequest request) {
        guardLockdown();
        User user = userRepository.findByEmail(userEmail).orElseThrow();
        
        if (!passwordEncoder.matches(request.getOldPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Mật khẩu cũ không chính xác");
        }
        
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setRequirePasswordChange(false);
        userRepository.save(user);
        redisTokenService.deleteRefreshToken(user.getId().toString());
    }
    
    @Transactional
    public void firstTimeChangePassword(String userEmail, FirstTimeChangePasswordRequest request) {
        guardLockdown();
        User user = userRepository.findByEmail(userEmail).orElseThrow();
        if (!user.getRequirePasswordChange()) {
            throw new IllegalArgumentException("Tài khoản này không cần đổi mật khẩu lần đầu");
        }
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setRequirePasswordChange(false);
        userRepository.save(user);
        redisTokenService.deleteRefreshToken(user.getId().toString());
    }

    /**
     * Sends a reset OTP. Always completes silently for unknown/inactive emails so the endpoint
     * cannot be used to enumerate accounts. Requests are throttled per email.
     */
    public void forgotPassword(ForgotPasswordRequest request) {
        guardLockdown();
        String email = request.getEmail().trim().toLowerCase();
        if (!redisTokenService.tryAcquireOtpRequestSlot(email, OTP_REQUEST_COOLDOWN_SECONDS)) {
            throw new IllegalArgumentException("Bạn vừa yêu cầu mã OTP. Vui lòng đợi " + OTP_REQUEST_COOLDOWN_SECONDS + " giây rồi thử lại.");
        }
        userRepository.findByEmail(email)
                .filter(user -> !"INACTIVE".equalsIgnoreCase(user.getStatus()))
                .ifPresent(user -> {
                    String otp = generateOtp();
                    redisTokenService.saveOtp(user.getEmail(), otp, OTP_TTL_MINUTES);
                    mailService.sendOtpEmail(user.getEmail(), user.getFullName(), otp, (int) OTP_TTL_MINUTES);
                });
    }

    public String verifyOtp(VerifyOtpRequest request) {
        guardLockdown();
        String email = request.getEmail().trim().toLowerCase();
        String storedOtp = redisTokenService.getOtp(email);
        if (storedOtp == null) {
            throw new IllegalArgumentException("OTP không hợp lệ hoặc đã hết hạn");
        }
        if (!java.security.MessageDigest.isEqual(storedOtp.getBytes(), request.getOtp().getBytes())) {
            long attempts = redisTokenService.incrementOtpAttempts(email, OTP_TTL_MINUTES);
            if (attempts >= MAX_OTP_ATTEMPTS) {
                redisTokenService.deleteOtp(email);
                throw new IllegalArgumentException("Nhập sai OTP quá " + MAX_OTP_ATTEMPTS + " lần. Vui lòng yêu cầu mã mới.");
            }
            throw new IllegalArgumentException("OTP không hợp lệ hoặc đã hết hạn");
        }
        redisTokenService.deleteOtp(email);
        String resetToken = UUID.randomUUID().toString();
        redisTokenService.saveResetToken(resetToken, email, RESET_TOKEN_TTL_MINUTES);
        return resetToken;
    }

    /** Revokes the user's refresh token so the session cannot be renewed. */
    public void logout(String userEmail) {
        userRepository.findByEmail(userEmail)
                .ifPresent(user -> redisTokenService.deleteRefreshToken(user.getId().toString()));
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        guardLockdown();
        String email = redisTokenService.getEmailByResetToken(request.getResetToken());
        if (email == null) {
            throw new IllegalArgumentException("Reset token không hợp lệ hoặc đã hết hạn");
        }
        
        User user = userRepository.findByEmail(email).orElseThrow();
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setRequirePasswordChange(false);
        userRepository.save(user);
        
        redisTokenService.deleteResetToken(request.getResetToken());
        redisTokenService.deleteRefreshToken(user.getId().toString());
    }

    /** Defence in depth: the path filter can be bypassed by routing quirks, the service cannot. */
    private void guardLockdown() {
        if (demoLockdown) {
            throw new com.hdung7903.erp.shared.demo.DemoLockdown.LockedException();
        }
    }

    private String generateOtp() {
        return String.valueOf(100000 + SECURE_RANDOM.nextInt(900000));
    }
}
