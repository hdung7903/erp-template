package com.hdung7903.erp.modules.auth.controller;

import com.hdung7903.erp.modules.auth.dto.*;
import com.hdung7903.erp.modules.auth.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    static final String REFRESH_COOKIE = "erp_refresh";
    private static final String REFRESH_COOKIE_PATH = "/api/v1/auth";

    private final com.hdung7903.erp.shared.security.JwtTokenProvider jwtTokenProvider;

    @org.springframework.beans.factory.annotation.Value("${app.auth.cookie-secure:true}")
    private boolean cookieSecure;

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return withRefreshCookie(authService.authenticateUser(request));
    }

    /**
     * The refresh token lives in an HttpOnly cookie so scripts (and any XSS) can never read it.
     * A body token is still accepted for non-browser clients.
     */
    @PostMapping("/refresh-token")
    public ResponseEntity<LoginResponse> refreshToken(
            @RequestBody(required = false) TokenRefreshRequest body,
            @CookieValue(name = REFRESH_COOKIE, required = false) String cookieToken) {
        String token = cookieToken != null && !cookieToken.isBlank() ? cookieToken
                : body != null ? body.getRefreshToken() : null;
        if (token == null || token.isBlank()) {
            throw new org.springframework.security.authentication.BadCredentialsException("Thiếu refresh token");
        }
        TokenRefreshRequest request = new TokenRefreshRequest();
        request.setRefreshToken(token);
        return withRefreshCookie(authService.refreshToken(request));
    }

    private ResponseEntity<LoginResponse> withRefreshCookie(LoginResponse response) {
        org.springframework.http.ResponseCookie cookie = org.springframework.http.ResponseCookie
                .from(REFRESH_COOKIE, response.getRefreshToken())
                .httpOnly(true).secure(cookieSecure).sameSite("Lax").path(REFRESH_COOKIE_PATH)
                .maxAge(java.time.Duration.ofMillis(jwtTokenProvider.getRefreshExpirationMs())).build();
        response.setRefreshToken(null);
        return ResponseEntity.ok().header(org.springframework.http.HttpHeaders.SET_COOKIE, cookie.toString()).body(response);
    }

    /** Permission codes of the signed-in user (role authorities excluded); the UI gates screens with these. */
    @GetMapping("/me/permissions")
    public java.util.List<String> myPermissions(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .map(org.springframework.security.core.GrantedAuthority::getAuthority)
                .filter(a -> !a.startsWith("ROLE_"))
                .sorted()
                .toList();
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(Authentication authentication) {
        if (authentication != null) {
            authService.logout(authentication.getName());
        }
        org.springframework.http.ResponseCookie cleared = org.springframework.http.ResponseCookie
                .from(REFRESH_COOKIE, "").httpOnly(true).secure(cookieSecure).sameSite("Lax")
                .path(REFRESH_COOKIE_PATH).maxAge(0).build();
        return ResponseEntity.ok().header(org.springframework.http.HttpHeaders.SET_COOKIE, cleared.toString())
                .body(Map.of("message", "Đăng xuất thành công"));
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(@Valid @RequestBody ChangePasswordRequest request, Authentication authentication) {
        authService.changePassword(authentication.getName(), request);
        return ResponseEntity.ok(Map.of("message", "Đổi mật khẩu thành công"));
    }

    @GetMapping("/me")
    public ResponseEntity<ProfileDto> getMyProfile(Authentication authentication) {
        return ResponseEntity.ok(authService.getProfile(authentication.getName()));
    }

    @PutMapping("/me")
    public ResponseEntity<ProfileDto> updateMyProfile(@Valid @RequestBody UpdateProfileRequest request, Authentication authentication) {
        return ResponseEntity.ok(authService.updateProfile(authentication.getName(), request));
    }
    
    @PostMapping("/first-time-change")
    public ResponseEntity<?> firstTimeChangePassword(@Valid @RequestBody FirstTimeChangePasswordRequest request, Authentication authentication) {
        authService.firstTimeChangePassword(authentication.getName(), request);
        return ResponseEntity.ok(Map.of("message", "Cập nhật mật khẩu lần đầu thành công"));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        authService.forgotPassword(request);
        return ResponseEntity.ok(Map.of("message", "Nếu email tồn tại trong hệ thống, mã OTP đã được gửi tới hộp thư của bạn"));
    }
    
    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        String resetToken = authService.verifyOtp(request);
        return ResponseEntity.ok(Map.of("resetToken", resetToken, "message", "Xác thực OTP thành công"));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.ok(Map.of("message", "Đặt lại mật khẩu thành công"));
    }
}
