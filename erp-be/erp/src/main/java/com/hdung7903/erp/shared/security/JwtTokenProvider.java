package com.hdung7903.erp.shared.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import jakarta.annotation.PostConstruct;
import com.hdung7903.erp.modules.setting.service.SystemConfigService;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.UUID;

@Component
@Slf4j
public class JwtTokenProvider {

    @Autowired
    private SystemConfigService systemConfigService;

    /** Base64-encoded HMAC key. When blank, a random per-process key is generated (dev only). */
    @Value("${app.jwt.secret:}")
    private String jwtSecret;

    @Value("${app.jwt.expiration-ms:3600000}")
    private long jwtExpirationMs; // 1 hour by default

    @Value("${app.jwt.refresh-expiration-ms:604800000}")
    private long refreshExpirationMs; // 7 days by default

    static final String CLAIM_TOKEN_TYPE = "typ";
    static final String TYPE_ACCESS = "access";
    static final String TYPE_REFRESH = "refresh";

    private SecretKey signingKey;

    @PostConstruct
    void initSigningKey() {
        if (jwtSecret == null || jwtSecret.isBlank()) {
            log.warn("APP_JWT_SECRET is not set: generating an ephemeral signing key. "
                    + "Tokens will be invalidated on restart. Set APP_JWT_SECRET in production.");
            this.signingKey = Jwts.SIG.HS256.key().build();
        } else {
            this.signingKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(jwtSecret));
        }
    }

    private SecretKey getSigningKey() {
        return signingKey;
    }

    /**
     * Access-token lifetime in ms. Driven by the `session_timeout` system setting (minutes)
     * when configured; otherwise falls back to the static property value.
     */
    private long resolveAccessExpirationMs() {
        try {
            Long minutes = systemConfigService.getSessionTimeoutMinutes();
            if (minutes != null && minutes > 0) {
                return minutes * 60_000L;
            }
        } catch (Exception e) {
            log.warn("Could not read session_timeout config, using default JWT expiration: {}", e.getMessage());
        }
        return jwtExpirationMs;
    }

    public String generateAccessToken(Authentication authentication) {
        CustomUserDetails userPrincipal = (CustomUserDetails) authentication.getPrincipal();
        return generateToken(userPrincipal.getUsername(), userPrincipal.getUser().getId().toString(), resolveAccessExpirationMs(), TYPE_ACCESS);
    }
    
    public String generateAccessTokenFromEmail(String email, String userId) {
        return generateToken(email, userId, resolveAccessExpirationMs(), TYPE_ACCESS);
    }

    public String generateRefreshToken(Authentication authentication) {
        CustomUserDetails userPrincipal = (CustomUserDetails) authentication.getPrincipal();
        return generateToken(userPrincipal.getUsername(), userPrincipal.getUser().getId().toString(), refreshExpirationMs, TYPE_REFRESH);
    }
    
    public String generateRefreshTokenFromEmail(String email, String userId) {
        return generateToken(email, userId, refreshExpirationMs, TYPE_REFRESH);
    }

    private String generateToken(String username, String userId, long expirationMs, String tokenType) {
        return Jwts.builder()
                .subject(username)
                .id(UUID.randomUUID().toString())
                .claim("userId", userId)
                .claim(CLAIM_TOKEN_TYPE, tokenType)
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

    /** Validates signature/expiry and that the token is an access token (refresh tokens are rejected). */
    public boolean validateAccessToken(String token) {
        return validateToken(token, TYPE_ACCESS);
    }

    /** Validates signature/expiry and that the token is a refresh token. */
    public boolean validateRefreshToken(String token) {
        return validateToken(token, TYPE_REFRESH);
    }

    private boolean validateToken(String token, String expectedType) {
        try {
            Claims claims = Jwts.parser().verifyWith(getSigningKey()).build()
                    .parseSignedClaims(token).getPayload();
            if (!expectedType.equals(claims.get(CLAIM_TOKEN_TYPE, String.class))) {
                log.warn("Rejected JWT: expected type '{}' but got '{}'", expectedType, claims.get(CLAIM_TOKEN_TYPE));
                return false;
            }
            return true;
        } catch (ExpiredJwtException e) {
            log.debug("JWT token is expired: {}", e.getMessage());
        } catch (JwtException | IllegalArgumentException e) {
            log.warn("Invalid JWT token: {}", e.getMessage());
        }
        return false;
    }

    public long getRefreshExpirationMs() {
        return refreshExpirationMs;
    }
}
