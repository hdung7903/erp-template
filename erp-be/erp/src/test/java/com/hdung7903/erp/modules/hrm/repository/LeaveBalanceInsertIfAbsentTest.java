package com.hdung7903.erp.modules.hrm.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class LeaveBalanceInsertIfAbsentTest {

    @Autowired LeaveBalanceRepository repo;
    @Autowired JdbcTemplate jdbc;

    @Test
    void secondInsertForSameUserYearIsNoOp() {
        UUID userId = jdbc.queryForObject("SELECT id FROM users LIMIT 1", UUID.class);
        jdbc.update("DELETE FROM leave_balances WHERE user_id=? AND year=2099", userId);
        assertEquals(1, repo.insertIfAbsent(UUID.randomUUID(), userId, 2099, new BigDecimal("12.0")));
        assertEquals(0, repo.insertIfAbsent(UUID.randomUUID(), userId, 2099, new BigDecimal("15.0")));
        assertEquals(0, new BigDecimal("12.0").compareTo(repo.findByUserIdAndYear(userId, 2099).orElseThrow().getTotalAllowed()));
    }
}
