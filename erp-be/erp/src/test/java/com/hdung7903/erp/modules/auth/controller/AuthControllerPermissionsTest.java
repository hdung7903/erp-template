package com.hdung7903.erp.modules.auth.controller;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AuthControllerPermissionsTest {

    @Test
    void returnsSortedPermissionCodesWithoutRoleAuthorities() {
        var auth = new UsernamePasswordAuthenticationToken("pm@hdung7903.id.vn", null, List.of(
                new SimpleGrantedAuthority("ROLE_PROJECT_MANAGER"),
                new SimpleGrantedAuthority("BILLING_VIEW"),
                new SimpleGrantedAuthority("ISSUE_CREATE")));

        List<String> codes = new AuthController(null, null).myPermissions(auth);

        assertEquals(List.of("BILLING_VIEW", "ISSUE_CREATE"), codes);
    }
}
