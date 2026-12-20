package com.hdung7903.erp.shared.bootstrap;

import com.hdung7903.erp.modules.user.entity.Role;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.RoleRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class BootstrapAdminRunnerTest {

    private final UserRepository users = mock(UserRepository.class);
    private final RoleRepository roles = mock(RoleRepository.class);
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final BootstrapAdminRunner runner = new BootstrapAdminRunner(users, roles, encoder);

    private void configure(String email, String password) {
        ReflectionTestUtils.setField(runner, "email", email);
        ReflectionTestUtils.setField(runner, "password", password);
        when(roles.findByName("ADMIN")).thenReturn(Optional.of(Role.builder().name("ADMIN").build()));
        when(users.findByEmail(any())).thenReturn(Optional.empty());
    }

    @Test
    void createsAdminWithForcedPasswordChangeWhenNoneActive() {
        configure("Boss@Example.com", "s3cret-pass");
        runner.run(null);
        ArgumentCaptor<User> c = ArgumentCaptor.forClass(User.class);
        verify(users).save(c.capture());
        User u = c.getValue();
        assertEquals("boss@example.com", u.getEmail());
        assertEquals("ACTIVE", u.getStatus());
        assertTrue(u.getRequirePasswordChange());
        assertTrue(encoder.matches("s3cret-pass", u.getPasswordHash()));
    }

    @Test
    void skipsWhenActiveAdminExistsOrNotConfiguredOrWeakPassword() {
        configure("a@b.com", "s3cret-pass");
        when(users.existsByRole_NameAndStatus("ADMIN", "ACTIVE")).thenReturn(true);
        runner.run(null);
        configure("", "");
        when(users.existsByRole_NameAndStatus("ADMIN", "ACTIVE")).thenReturn(false);
        runner.run(null);
        configure("a@b.com", "short");
        runner.run(null);
        verify(users, never()).save(any());
    }
}
