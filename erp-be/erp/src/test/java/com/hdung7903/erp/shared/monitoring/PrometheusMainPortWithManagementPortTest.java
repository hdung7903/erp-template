package com.hdung7903.erp.shared.monitoring;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

/**
 * With a dedicated management port configured, only requests whose connector local port equals that port
 * may bypass authentication (exercises SecurityConfig#isInternalManagementRequest through the real filter
 * chain by faking the local port); everything on any other port stays ADMIN-only.
 */
@SpringBootTest(properties = {"management.endpoints.web.exposure.include=health,info,prometheus", "management.server.port=8081"})
class PrometheusMainPortWithManagementPortTest {

    private static final String PROMETHEUS = "/api/v1/actuator/prometheus";

    @Autowired WebApplicationContext wac;
    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(wac).apply(springSecurity()).build();
    }

    @Test
    void anonymousIsRejected() throws Exception {
        mvc.perform(get(PROMETHEUS)).andExpect(status().is(org.hamcrest.Matchers.anyOf(
                org.hamcrest.Matchers.is(401), org.hamcrest.Matchers.is(403))));
    }

    @Test
    void mainPortLocalPortIsRejected() throws Exception {
        mvc.perform(get(PROMETHEUS).with(onPort(8080))).andExpect(status().is(org.hamcrest.Matchers.anyOf(
                org.hamcrest.Matchers.is(401), org.hamcrest.Matchers.is(403))));
    }

    @Test
    void managementPortRequestBypassesAuthentication() throws Exception {
        // 404 is fine (no management context under MockMvc); what matters is that security let it through
        int code = mvc.perform(get(PROMETHEUS).with(onPort(8081))).andReturn().getResponse().getStatus();
        org.junit.jupiter.api.Assertions.assertFalse(code == 401 || code == 403, "unexpected status " + code);
    }

    @Test
    void managementPortDoesNotOpenNonActuatorPaths() throws Exception {
        mvc.perform(get("/api/v1/users").with(onPort(8081))).andExpect(status().is(org.hamcrest.Matchers.anyOf(
                org.hamcrest.Matchers.is(401), org.hamcrest.Matchers.is(403))));
    }

    private static org.springframework.test.web.servlet.request.RequestPostProcessor onPort(int port) {
        return request -> {
            ((org.springframework.mock.web.MockHttpServletRequest) request).setLocalPort(port);
            return request;
        };
    }

    @Test
    @WithMockUser(roles = "USER")
    void nonAdminIsForbidden() throws Exception {
        mvc.perform(get(PROMETHEUS)).andExpect(status().isForbidden());
    }
}
