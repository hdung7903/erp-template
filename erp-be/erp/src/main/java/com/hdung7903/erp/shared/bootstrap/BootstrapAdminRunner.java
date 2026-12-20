package com.hdung7903.erp.shared.bootstrap;

import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.RoleRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/**
 * Optional first-admin bootstrap. Because the publicly-known seed accounts are disabled outside demo
 * mode (V29/V30), a fresh deployment has no admin. When APP_BOOTSTRAP_ADMIN_EMAIL and
 * APP_BOOTSTRAP_ADMIN_PASSWORD are both set and no ACTIVE admin exists, one is created with
 * require_password_change=true. The password is never logged.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class BootstrapAdminRunner implements ApplicationRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.bootstrap-admin.email:}")
    private String email;

    @Value("${app.bootstrap-admin.password:}")
    private String password;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (email == null || email.isBlank() || password == null || password.isBlank()) return;
        if (userRepository.existsByRole_NameAndStatus("ADMIN", "ACTIVE")) {
            log.info("Bootstrap admin skipped: an active admin already exists");
            return;
        }
        if (password.length() < 8) {
            log.warn("Bootstrap admin skipped: APP_BOOTSTRAP_ADMIN_PASSWORD must be at least 8 characters");
            return;
        }
        String normalized = email.trim().toLowerCase();
        if (userRepository.findByEmail(normalized).isPresent()) {
            log.warn("Bootstrap admin skipped: a user with email {} already exists", normalized);
            return;
        }
        var role = roleRepository.findByName("ADMIN").orElse(null);
        if (role == null) {
            log.warn("Bootstrap admin skipped: ADMIN role not found");
            return;
        }
        userRepository.save(User.builder()
                .email(normalized)
                .fullName("Administrator")
                .passwordHash(passwordEncoder.encode(password))
                .role(role)
                .status("ACTIVE")
                .joinDate(LocalDate.now())
                .requirePasswordChange(true)
                .build());
        log.info("Bootstrap admin created: {} (password change required at first login)", normalized);
    }
}
