package com.hdung7903.erp.shared.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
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
}
