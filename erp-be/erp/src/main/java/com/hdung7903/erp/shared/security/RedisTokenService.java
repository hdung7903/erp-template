package com.hdung7903.erp.shared.security;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Service
@RequiredArgsConstructor
public class RedisTokenService {

    private final StringRedisTemplate redisTemplate;

    private static final String REFRESH_TOKEN_PREFIX = "refresh_token:";
    private static final String OTP_PREFIX = "otp:";
    private static final String RESET_TOKEN_PREFIX = "reset_token:";
    private static final String OTP_ATTEMPTS_PREFIX = "otp_attempts:";
    private static final String OTP_COOLDOWN_PREFIX = "otp_cooldown:";

    // --- Refresh Token ---
    public void saveRefreshToken(String userId, String token, long durationMs) {
        redisTemplate.opsForValue().set(REFRESH_TOKEN_PREFIX + userId, token, Duration.ofMillis(durationMs));
    }

    public String getRefreshToken(String userId) {
        return redisTemplate.opsForValue().get(REFRESH_TOKEN_PREFIX + userId);
    }

    public void deleteRefreshToken(String userId) {
        redisTemplate.delete(REFRESH_TOKEN_PREFIX + userId);
    }

    // --- OTP ---
    public void saveOtp(String email, String otp, long durationMinutes) {
        redisTemplate.opsForValue().set(OTP_PREFIX + email, otp, Duration.ofMinutes(durationMinutes));
    }

    public String getOtp(String email) {
        return redisTemplate.opsForValue().get(OTP_PREFIX + email);
    }

    public void deleteOtp(String email) {
        redisTemplate.delete(java.util.List.of(OTP_PREFIX + email, OTP_ATTEMPTS_PREFIX + email));
    }

    /** Increments the failed-attempt counter for an email's OTP and returns the new count. */
    public long incrementOtpAttempts(String email, long ttlMinutes) {
        String key = OTP_ATTEMPTS_PREFIX + email;
        Long count = redisTemplate.opsForValue().increment(key);
        if (count != null && count == 1L) {
            redisTemplate.expire(key, Duration.ofMinutes(ttlMinutes));
        }
        return count == null ? 0 : count;
    }

    /** Returns true if the caller may request a new OTP now (sets a cooldown marker atomically). */
    public boolean tryAcquireOtpRequestSlot(String email, long cooldownSeconds) {
        Boolean ok = redisTemplate.opsForValue()
                .setIfAbsent(OTP_COOLDOWN_PREFIX + email, "1", Duration.ofSeconds(cooldownSeconds));
        return Boolean.TRUE.equals(ok);
    }
    
    // --- Reset Token ---
    public void saveResetToken(String token, String email, long durationMinutes) {
        redisTemplate.opsForValue().set(RESET_TOKEN_PREFIX + token, email, Duration.ofMinutes(durationMinutes));
    }
    
    public String getEmailByResetToken(String token) {
        return redisTemplate.opsForValue().get(RESET_TOKEN_PREFIX + token);
    }
    
    public void deleteResetToken(String token) {
        redisTemplate.delete(RESET_TOKEN_PREFIX + token);
    }
}
