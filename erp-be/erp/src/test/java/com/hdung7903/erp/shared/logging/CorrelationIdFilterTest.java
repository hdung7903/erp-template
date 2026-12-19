package com.hdung7903.erp.shared.logging;

import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class CorrelationIdFilterTest {

    private final CorrelationIdFilter filter = new CorrelationIdFilter();

    private String run(String incoming, AtomicReference<String> mdcSeen) throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest();
        if (incoming != null) req.addHeader(CorrelationIdFilter.HEADER, incoming);
        MockHttpServletResponse res = new MockHttpServletResponse();
        filter.doFilter(req, res, new MockFilterChain() {
            @Override
            public void doFilter(jakarta.servlet.ServletRequest rq, jakarta.servlet.ServletResponse rs) {
                mdcSeen.set(MDC.get(CorrelationIdFilter.MDC_KEY));
            }
        });
        return res.getHeader(CorrelationIdFilter.HEADER);
    }

    @Test
    void echoesValidIncomingIdAndPutsItInMdc() throws Exception {
        AtomicReference<String> seen = new AtomicReference<>();
        assertEquals("abc-123.X_y", run("abc-123.X_y", seen));
        assertEquals("abc-123.X_y", seen.get());
        assertNull(MDC.get(CorrelationIdFilter.MDC_KEY), "MDC must be cleared after the request");
    }

    @Test
    void generatesIdWhenMissing() throws Exception {
        AtomicReference<String> seen = new AtomicReference<>();
        String id = run(null, seen);
        assertNotNull(id);
        assertEquals(id, seen.get());
    }

    @Test
    void replacesUnsafeIncomingId() throws Exception {
        AtomicReference<String> seen = new AtomicReference<>();
        String id = run("bad id\nforged", seen);
        assertNotEquals("bad id\nforged", id);
        assertDoesNotThrow(() -> java.util.UUID.fromString(id));
    }
}
