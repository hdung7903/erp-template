package com.hdung7903.erp.shared.demo;

import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Keeps a public demo usable: visitors may change a demo password or lock an account, so every
 * night the demo accounts get their known password and ACTIVE status back. Business data is
 * only wiped when app.demo.reset-data=true, then re-seeded.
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
    private final JdbcTemplate jdbc;
    private final DemoDataSeeder seeder;

    @Value("${app.demo.reset-data:false}")
    private boolean resetData;

    /** Children first; the remaining project-scoped rows go with the project (ON DELETE CASCADE). */
    static final List<String> BUSINESS_TABLES = List.of(
            "payroll_periods", "payroll_employee_profiles", "work_logs", "timesheet_submissions", "issue_status_history", "issue_links", "release_issues",
            "releases", "allocations", "client_contracts", "tickets", "clients", "projects");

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
        if (resetData) resetBusinessData();
    }

    /** Wipes project/ticket/billing data left behind by visitors and re-seeds the pristine demo set. */
    void resetBusinessData() {
        for (String table : BUSINESS_TABLES) jdbc.update("DELETE FROM " + table);
        seeder.run(new DefaultApplicationArguments());
        log.info("Demo reset: business data wiped and re-seeded");
    }
}
