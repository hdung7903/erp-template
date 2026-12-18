package com.hdung7903.erp.shared.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import com.hdung7903.erp.modules.setting.service.SystemConfigService;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.UUID;

@Component
@Slf4j
public class JwtTokenProvider {

    @Autowired
    private SystemConfigService systemConfigService;

    @Value("${app.jwt.secret:404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970}")
    private String jwtSecret;

    @Value("${app.jwt.expiration-ms:3600000}")
    private long jwtExpirationMs; // 1 hour by default

    @Value("${app.jwt.refresh-expiration-ms:604800000}")
    private long refreshExpirationMs; // 7 days by default

    private SecretKey getSigningKey() {
        byte[] keyBytes = Decoders.BASE64.decode(jwtSecret);
        return Keys.hmacShaKeyFor(keyBytes);
    }

    /**
     * Access-token lifetime in ms. Driven by the `session_timeout` system setting (minutes)
     * when configured; otherwise falls back to the static property value.
     */
    private long resolveAccessExpirationMs() {
        try {
            Long minutes = systemConfigService.getSessionTimeoutMinutes();
            if (minutes != null) {
                return minutes * 60_000L;
            }
        } catch (Exception e) {
            log.warn("Could not read session_timeout config, using default JWT expiration: {}", e.getMessage());
        }
        return jwtExpirationMs;
    }

    public String generateAccessToken(Authentication authentication) {
        CustomUserDetails userPrincipal = (CustomUserDetails) authentication.getPrincipal();
        return generateToken(userPrincipal.getUsername(), userPrincipal.getUser().getId().toString(), resolveAccessExpirationMs());
    }
    
    public String generateAccessTokenFromEmail(String email, String userId) {
        return generateToken(email, userId, resolveAccessExpirationMs());
    }

    public String generateRefreshToken(Authentication authentication) {
        CustomUserDetails userPrincipal = (CustomUserDetails) authentication.getPrincipal();
        return generateToken(userPrincipal.getUsername(), userPrincipal.getUser().getId().toString(), refreshExpirationMs);
    }
    
    public String generateRefreshTokenFromEmail(String email, String userId) {
        return generateToken(email, userId, refreshExpirationMs);
    }

    private String generateToken(String username, String userId, long expirationMs) {
        return Jwts.builder()
                .subject(username)
                .claim("userId", userId)
                .issuedAt(new Date())
                .expiration(new Date((new Date()).getTime() + expirationMs))
                .signWith(getSigningKey())
                .compact();
    }

    public String getUsernameFromJwtToken(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .getSubject();
    }

    public boolean validateJwtToken(String authToken) {
        try {
            Jwts.parser().verifyWith(getSigningKey()).build().parseSignedClaims(authToken);
            return true;
        } catch (MalformedJwtException e) {
            log.error("Invalid JWT token: {}", e.getMessage());
        } catch (ExpiredJwtException e) {
            log.error("JWT token is expired: {}", e.getMessage());
        } catch (UnsupportedJwtException e) {
            log.error("JWT token is unsupported: {}", e.getMessage());
        } catch (IllegalArgumentException e) {
            log.error("JWT claims string is empty: {}", e.getMessage());
        }
        return false;
    }
    
    public long getRefreshExpirationMs() {
        return refreshExpirationMs;
    }
}
