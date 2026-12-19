package com.hdung7903.erp.shared.demo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.hdung7903.erp.modules.auth.dto.LoginRequest;
import com.hdung7903.erp.modules.auth.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest(properties = {"app.demo.lockdown=true", "app.demo.enabled=true"})
class DemoLockdownTest {

    @Autowired WebApplicationContext wac;
    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(wac).apply(springSecurity()).build();
    }
    @Autowired AuthService authService;

    private static LoginRequest login(String email, String password) {
        LoginRequest r = new LoginRequest();
        r.setEmail(email);
        r.setPassword(password);
        return r;
    }

    @Test
    void nonDemoEmailGetsGenericInvalidCredentials() {
        var ex = assertThrows(BadCredentialsException.class,
                () -> authService.authenticateUser(login("someone@example.com", "x")));
        assertThat(ex.getMessage()).isEqualTo("Tài khoản hoặc mật khẩu không chính xác");
    }

    @Test
    void demoAccountCanStillLogIn() {
        var res = authService.authenticateUser(login("admin@hdung7903.id.vn", DemoDataSeeder.DEMO_PASSWORD));
        assertThat(res.getAccessToken()).isNotBlank();
    }

    @Test
    void recoveryAndPasswordEndpointsAreForbidden() throws Exception {
        for (String p : new String[]{"forgot-password", "verify-otp", "reset-password"}) {
            mvc.perform(post("/api/v1/auth/" + p).contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("DEMO_LOCKDOWN"));
        }
    }

    @Test
    void onboardingEndpointIsForbidden() throws Exception {
        mvc.perform(post("/api/v1/hrm/employees").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void webSocketHandshakeIsRefused() throws Exception {
        mvc.perform(get("/api/v1/ws/chat")).andExpect(status().isForbidden());
    }

    @Test
    void infoExposesBooleanFlag() throws Exception {
        mvc.perform(get("/api/v1/actuator/info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.app.demoLockdown").value(true))
                .andExpect(jsonPath("$.app.name").value("HDWorkspace"));
    }
}
