package com.hdung7903.erp.shared.security;

import com.hdung7903.erp.modules.setting.service.SystemConfigService;
import io.jsonwebtoken.Jwts;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Base64;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class JwtTokenProviderTest {

    private static final String SECRET = Base64.getEncoder()
            .encodeToString("0123456789abcdef0123456789abcdef".getBytes());

    private JwtTokenProvider provider;

    @BeforeEach
    void setUp() {
        provider = new JwtTokenProvider();
        SystemConfigService configService = mock(SystemConfigService.class);
        when(configService.getSessionTimeoutMinutes()).thenReturn(null);
        ReflectionTestUtils.setField(provider, "systemConfigService", configService);
        ReflectionTestUtils.setField(provider, "jwtSecret", SECRET);
        ReflectionTestUtils.setField(provider, "jwtExpirationMs", 60_000L);
        ReflectionTestUtils.setField(provider, "refreshExpirationMs", 120_000L);
        provider.initSigningKey();
    }

    @Test
    void accessToken_isAcceptedOnlyAsAccessToken() {
        String access = provider.generateAccessTokenFromEmail("dev@hdung7903.id.vn", "u1");

        assertThat(provider.validateAccessToken(access)).isTrue();
        assertThat(provider.validateRefreshToken(access)).isFalse();
        assertThat(provider.getUsernameFromJwtToken(access)).isEqualTo("dev@hdung7903.id.vn");
    }

    @Test
    void refreshToken_cannotBeUsedAsAccessToken() {
        String refresh = provider.generateRefreshTokenFromEmail("dev@hdung7903.id.vn", "u1");

        assertThat(provider.validateRefreshToken(refresh)).isTrue();
        assertThat(provider.validateAccessToken(refresh)).isFalse();
    }

    @Test
    void legacyTokenWithoutType_isRejected() {
        String legacy = Jwts.builder()
                .subject("dev@hdung7903.id.vn")
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(io.jsonwebtoken.security.Keys.hmacShaKeyFor(Base64.getDecoder().decode(SECRET)))
                .compact();

        assertThat(provider.validateAccessToken(legacy)).isFalse();
    }

    @Test
    void tamperedOrGarbageToken_isRejected() {
        String access = provider.generateAccessTokenFromEmail("dev@hdung7903.id.vn", "u1");

        assertThat(provider.validateAccessToken(access + "x")).isFalse();
        assertThat(provider.validateAccessToken("not-a-jwt")).isFalse();
        assertThat(provider.validateAccessToken("")).isFalse();
    }

    @Test
    void blankSecret_generatesEphemeralKey() {
        JwtTokenProvider devProvider = new JwtTokenProvider();
        ReflectionTestUtils.setField(devProvider, "systemConfigService", mock(SystemConfigService.class));
        ReflectionTestUtils.setField(devProvider, "jwtSecret", "");
        ReflectionTestUtils.setField(devProvider, "jwtExpirationMs", 60_000L);
        devProvider.initSigningKey();

        String token = devProvider.generateAccessTokenFromEmail("a@hdung7903.id.vn", "u1");
        assertThat(devProvider.validateAccessToken(token)).isTrue();
        // A token signed by another key must not validate
        assertThat(provider.validateAccessToken(token)).isFalse();
    }
}
