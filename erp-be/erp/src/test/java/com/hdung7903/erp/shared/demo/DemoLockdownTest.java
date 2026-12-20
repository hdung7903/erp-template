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
    void encodedAndNormalizedVariantsAreForbidden() throws Exception {
        for (String uri : new String[]{
                "/api/v1/auth/change%2Dpassword", "/api/v1/auth/change-password/",
                "/api/v1/auth/CHANGE-password", "/api/v1/auth/first%2Dtime-change",
                "/api/v1/tickets/upload", "/api/v1/tickets/%75pload",
                "/api/v1/issues/" + java.util.UUID.randomUUID() + "/attachments"}) {
            mvc.perform(post(java.net.URI.create(uri)).contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("DEMO_LOCKDOWN"));
        }
        for (String uri : new String[]{"/api/v1/%77s/chat", "/api/v1/ws/c%68at"}) {
            mvc.perform(get(java.net.URI.create(uri))).andExpect(status().isForbidden());
        }
        // ;params and // are additionally rejected outright by Spring Security's StrictHttpFirewall (400)
        for (String uri : new String[]{"/api/v1/auth/change-password;x=1", "/api/v1//auth/change-password"}) {
            mvc.perform(post(java.net.URI.create(uri)).contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andExpect(status().is4xxClientError());
        }
    }

    @Test
    void serviceGuardsBlockEvenIfFilterIsBypassed() {
        var locked = com.hdung7903.erp.shared.demo.DemoLockdown.LockedException.class;
        assertThrows(locked, () -> authService.changePassword("admin@hdung7903.id.vn", new com.hdung7903.erp.modules.auth.dto.ChangePasswordRequest()));
        assertThrows(locked, () -> authService.firstTimeChangePassword("admin@hdung7903.id.vn", new com.hdung7903.erp.modules.auth.dto.FirstTimeChangePasswordRequest()));
        assertThrows(locked, () -> authService.forgotPassword(new com.hdung7903.erp.modules.auth.dto.ForgotPasswordRequest()));
        assertThrows(locked, () -> authService.verifyOtp(new com.hdung7903.erp.modules.auth.dto.VerifyOtpRequest()));
        assertThrows(locked, () -> authService.resetPassword(new com.hdung7903.erp.modules.auth.dto.ResetPasswordRequest()));
    }

    @Autowired com.hdung7903.erp.modules.user.service.RolePermissionService rolePermissionService;

    @Test
    void roleAndPermissionCreationAreLocked() {
        var locked = com.hdung7903.erp.shared.demo.DemoLockdown.LockedException.class;
        assertThrows(locked, () -> rolePermissionService.createRole(new com.hdung7903.erp.modules.user.dto.CreateRoleRequest()));
        assertThrows(locked, () -> rolePermissionService.createPermission(new com.hdung7903.erp.modules.user.dto.CreatePermissionRequest()));
    }

    @Autowired com.hdung7903.erp.modules.setting.service.SystemConfigService systemConfigService;

    @Test
    void systemConfigWritesAreLocked() {
        assertThrows(com.hdung7903.erp.shared.demo.DemoLockdown.LockedException.class,
                () -> systemConfigService.updateConfigs(java.util.Map.of("session_timeout", "1")));
    }

    @Test
    void infoExposesBooleanFlag() throws Exception {
        mvc.perform(get("/api/v1/actuator/info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.app.demoLockdown").value(true))
                .andExpect(jsonPath("$.app.name").value("HDWorkspace"));
    }
}
