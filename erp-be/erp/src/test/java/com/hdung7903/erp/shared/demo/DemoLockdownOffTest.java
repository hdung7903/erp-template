package com.hdung7903.erp.shared.demo;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
class DemoLockdownOffTest {

    @Autowired WebApplicationContext wac;
    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(wac).apply(springSecurity()).build();
    }

    @Test
    void lockdownOffLeavesEndpointsOpenAndFlagFalse() throws Exception {
        mvc.perform(post("/api/v1/auth/forgot-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"nobody@example.com\"}")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/actuator/info")).andExpect(jsonPath("$.app.demoLockdown").value(false));
    }

    @Test
    void encodedVariantsUnchangedWhenLockdownOff() throws Exception {
        mvc.perform(post(java.net.URI.create("/api/v1/auth/forgot%2Dpassword")).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"encoded@example.com\"}")).andExpect(status().isOk());
    }
}
