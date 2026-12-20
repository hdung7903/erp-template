package com.hdung7903.erp.shared.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ClientIpResolverTest {

    private static MockHttpServletRequest req(String xff) {
        MockHttpServletRequest r = new MockHttpServletRequest();
        r.setRemoteAddr("10.0.0.9");
        if (xff != null) r.addHeader("X-Forwarded-For", xff);
        return r;
    }

    @Test
    void zeroHopsIgnoresHeader() {
        assertEquals("10.0.0.9", new ClientIpResolver(0).resolve(req("1.1.1.1")));
    }

    @Test
    void defaultPropertyIsZeroSoForgedHeaderIsIgnored() throws Exception {
        java.util.Properties props = new java.util.Properties();
        try (var in = getClass().getResourceAsStream("/application.properties")) { props.load(in); }
        String v = props.getProperty("app.rate-limit.trusted-proxy-hops");
        assertEquals("${APP_RATE_LIMIT_TRUSTED_PROXY_HOPS:0}", v);
        assertEquals("10.0.0.9", new ClientIpResolver(0).resolve(req("6.6.6.6, 2.2.2.2")));
    }

    @Test
    void negativeHopsTreatedAsZero() {
        assertEquals("10.0.0.9", new ClientIpResolver(-3).resolve(req("1.1.1.1")));
    }

    @Test
    void oneHopTakesLastEntryAndIgnoresForgedLeftmost() {
        assertEquals("2.2.2.2", new ClientIpResolver(1).resolve(req("6.6.6.6, 2.2.2.2")));
        assertEquals("2.2.2.2", new ClientIpResolver(1).resolve(req(" 2.2.2.2 ")));
    }

    @Test
    void twoHopsTakesSecondFromRight() {
        ClientIpResolver r = new ClientIpResolver(2);
        assertEquals("2.2.2.2", r.resolve(req("6.6.6.6, 2.2.2.2, 172.18.0.2")));
        assertEquals("2.2.2.2", r.resolve(req("2.2.2.2, 172.18.0.2")));
    }

    @Test
    void fewerEntriesThanHopsFallsBackToRemoteAddr() {
        assertEquals("10.0.0.9", new ClientIpResolver(2).resolve(req("2.2.2.2")));
        assertEquals("10.0.0.9", new ClientIpResolver(3).resolve(req("1.1.1.1, 2.2.2.2")));
    }

    @Test
    void missingBlankOrMalformedHeaderFallsBack() {
        ClientIpResolver r = new ClientIpResolver(1);
        assertEquals("10.0.0.9", r.resolve(req(null)));
        assertEquals("10.0.0.9", r.resolve(req("")));
        assertEquals("10.0.0.9", r.resolve(req("   ")));
        assertEquals("10.0.0.9", r.resolve(req("1.1.1.1,")));
        assertEquals("10.0.0.9", r.resolve(req(",")));
        assertEquals("10.0.0.9", r.resolve(req("x".repeat(100))));
    }

    @Test
    void ipv6Supported() {
        assertEquals("2001:db8::1", new ClientIpResolver(1).resolve(req("6.6.6.6, 2001:db8::1")));
        assertEquals("2001:db8::1", new ClientIpResolver(2).resolve(req("2001:db8::1, ::1")));
    }

    @Test
    void zeroHopsWithForwardedHeaderWarnsOnlyOnce() {
        var logger = (ch.qos.logback.classic.Logger) org.slf4j.LoggerFactory.getLogger(ClientIpResolver.class);
        var appender = new ch.qos.logback.core.read.ListAppender<ch.qos.logback.classic.spi.ILoggingEvent>();
        appender.start();
        logger.addAppender(appender);
        try {
            ClientIpResolver resolver = new ClientIpResolver(0);
            resolver.resolve(req(null));
            assertEquals(0, appender.list.size());
            resolver.resolve(req("1.1.1.1"));
            resolver.resolve(req("2.2.2.2"));
            assertEquals(1, appender.list.size());
            assertEquals(ch.qos.logback.classic.Level.WARN, appender.list.get(0).getLevel());
        } finally {
            logger.detachAppender(appender);
        }
    }
}
