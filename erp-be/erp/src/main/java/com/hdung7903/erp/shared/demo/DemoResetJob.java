package com.hdung7903.erp.shared.demo;

import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Keeps a public demo usable: visitors may change a demo password or lock an account, so every
 * night the demo accounts get their known password and ACTIVE status back. Business data
 * (projects, issues, worklogs) is intentionally left alone.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.demo.enabled", havingValue = "true")
public class DemoResetJob {

    static final List<String> DEMO_EMAILS = List.of(
            "admin@hdung7903.id.vn", "hr@hdung7903.id.vn", "pm@hdung7903.id.vn", "dev@hdung7903.id.vn");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Scheduled(cron = "${app.demo.reset-cron:0 0 3 * * *}")
    @Transactional
    public void resetDemoAccounts() {
        int n = 0;
        for (String email : DEMO_EMAILS) {
            var user = userRepository.findByEmail(email).orElse(null);
            if (user == null) continue;
            user.setPasswordHash(passwordEncoder.encode(DemoDataSeeder.DEMO_PASSWORD));
            user.setStatus("ACTIVE");
            userRepository.save(user);
            n++;
        }
        log.info("Demo reset: restored {} demo accounts", n);
    }
}
