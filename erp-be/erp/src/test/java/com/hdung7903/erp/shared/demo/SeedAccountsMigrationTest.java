package com.hdung7903.erp.shared.demo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.hdung7903.erp.modules.auth.dto.LoginRequest;
import com.hdung7903.erp.modules.auth.service.AuthService;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StreamUtils;

/** V29 disables the publicly-known seeded accounts; demo mode brings them back. */
@SpringBootTest(properties = "app.demo.enabled=true")
@Transactional
class SeedAccountsMigrationTest {

    private static final String PUBLIC_HASH = "$2b$12$BhKdjCbEfo31hDzeCK1TFeHCnyGzQYc1HPR4pTiYqAj7jU1Y/QJ.y";

    @Autowired JdbcTemplate jdbc;
    @Autowired AuthService authService;
    @Autowired DemoDataSeeder seeder;

    private static LoginRequest login(String email, String password) {
        LoginRequest r = new LoginRequest();
        r.setEmail(email);
        r.setPassword(password);
        return r;
    }

    private void runMigration() throws Exception {
        // Simulate a DB created by V5 (public hash), then apply V29's SQL
        jdbc.update("UPDATE users SET status='ACTIVE', password_hash=? WHERE id::text LIKE 'd_a8fb21-%'", PUBLIC_HASH);
        String sql = StreamUtils.copyToString(
                new ClassPathResource("db/migration/V29__Disable_Public_Seed_Accounts.sql").getInputStream(),
                StandardCharsets.UTF_8);
        jdbc.execute(sql);
    }

    @Test
    void publicSeedAccountsCannotLogInAfterMigration() throws Exception {
        runMigration();
        assertThat(jdbc.queryForObject(
                "SELECT count(*) FROM users WHERE id::text LIKE 'd_a8fb21-%' AND status='INACTIVE'", Integer.class))
                .isEqualTo(4);
        assertThrows(RuntimeException.class,
                () -> authService.authenticateUser(login("admin@hdung7903.id.vn", "123456789")));
    }

    @Test
    void migrationLeavesAccountsWithChangedPasswordAlone() throws Exception {
        jdbc.update("UPDATE users SET password_hash='$2b$12$changedchangedchangedchangedchangedchangedchangedchange' WHERE email='hr@hdung7903.id.vn'");
        String sql = StreamUtils.copyToString(
                new ClassPathResource("db/migration/V29__Disable_Public_Seed_Accounts.sql").getInputStream(),
                StandardCharsets.UTF_8);
        jdbc.execute(sql);
        assertThat(jdbc.queryForObject(
                "SELECT status FROM users WHERE email='hr@hdung7903.id.vn'", String.class)).isEqualTo("ACTIVE");
    }

    @Test
    void demoSeederReactivatesAccounts() throws Exception {
        runMigration();
        seeder.run(null);
        assertThat(authService.authenticateUser(login("admin@hdung7903.id.vn", DemoDataSeeder.DEMO_PASSWORD))
                .getAccessToken()).isNotBlank();
    }

    private void runV30() throws Exception {
        jdbc.execute(StreamUtils.copyToString(
                new ClassPathResource("db/migration/V30__Disable_Seed_Accounts_By_Identity.sql").getInputStream(),
                StandardCharsets.UTF_8));
    }

    @Test
    void v30DisablesSeedAccountsEvenWhenHashWasReEncoded() throws Exception {
        // DemoResetJob re-encodes the demo password with a fresh salt: V29's exact-hash match misses it
        String reEncoded = new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder()
                .encode(DemoDataSeeder.DEMO_PASSWORD);
        jdbc.update("UPDATE users SET status='ACTIVE', password_hash=? WHERE id::text LIKE 'd_a8fb21-%'", reEncoded);
        runV29Only();
        assertThat(jdbc.queryForObject(
                "SELECT count(*) FROM users WHERE id::text LIKE 'd_a8fb21-%' AND status='ACTIVE'", Integer.class))
                .isEqualTo(4);
        runV30();
        assertThat(jdbc.queryForObject(
                "SELECT count(*) FROM users WHERE id::text LIKE 'd_a8fb21-%' AND status='INACTIVE' AND password_hash='!DISABLED'",
                Integer.class)).isEqualTo(4);
        assertThrows(RuntimeException.class,
                () -> authService.authenticateUser(login("admin@hdung7903.id.vn", DemoDataSeeder.DEMO_PASSWORD)));
    }

    @Test
    void demoSeederReactivatesAccountsDisabledByV30() throws Exception {
        runV30();
        assertThrows(RuntimeException.class,
                () -> authService.authenticateUser(login("hr@hdung7903.id.vn", DemoDataSeeder.DEMO_PASSWORD)));
        seeder.run(null);
        assertThat(authService.authenticateUser(login("hr@hdung7903.id.vn", DemoDataSeeder.DEMO_PASSWORD))
                .getAccessToken()).isNotBlank();
    }

    private void runV29Only() throws Exception {
        jdbc.execute(StreamUtils.copyToString(
                new ClassPathResource("db/migration/V29__Disable_Public_Seed_Accounts.sql").getInputStream(),
                StandardCharsets.UTF_8));
    }
}
