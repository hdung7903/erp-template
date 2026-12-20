package com.hdung7903.erp.shared.security;

import org.junit.jupiter.api.Test;

import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AuthRateLimitFilterTest {

    @Test
    void blocksAfterLimitAndRecoversAfterWindow() {
        AuthRateLimitFilter f = new AuthRateLimitFilter(3, 60, new ClientIpResolver(1));
        for (int i = 0; i < 3; i++) assertEquals(0, f.tryAcquire("k", 1000 + i));
        assertTrue(f.tryAcquire("k", 2000) > 0);
        assertEquals(0, f.tryAcquire("other", 2000));
        assertEquals(0, f.tryAcquire("k", 1000 + 60_000));
    }

    private static boolean skipped(AuthRateLimitFilter f, String uri) {
        MockHttpServletRequest r = new MockHttpServletRequest("POST", uri);
        r.setRequestURI(uri);
        return f.shouldNotFilter(r);
    }

    @Test
    void percentEncodedPathStillLimited() {
        AuthRateLimitFilter f = new AuthRateLimitFilter(3, 60, new ClientIpResolver(0));
        assertFalse(skipped(f, "/api/v1/auth/login"));
        assertFalse(skipped(f, "/api/v1/auth/logi%6e"));
        assertFalse(skipped(f, "/api/v1/auth/refresh-token"));
        assertTrue(skipped(f, "/api/v1/auth/me"));
    }
}
