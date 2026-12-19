package com.hdung7903.erp.shared.audit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@Transactional
class AuditLogQueryServiceTest {

    @Autowired AuditLogQueryService service;
    @Autowired AuditLogRepository repository;

    private void log(String email, String action, String entity, LocalDateTime at) {
        repository.save(AuditLog.builder().userEmail(email).action(action).entityName(entity)
                .entityId(UUID.randomUUID()).details("d").createdAt(at).build());
    }

    @Test
    void filtersByEntityActionUserAndDateAndPagesNewestFirst() {
        String tag = "audit-test-" + UUID.randomUUID().toString().substring(0, 8);
        LocalDateTime now = LocalDateTime.of(2030, 5, 10, 12, 0);
        log(tag + "@x.vn", "CREATE", "ZZIssue", now.minusDays(2));
        log(tag + "@x.vn", "UPDATE", "ZZIssue", now.minusDays(1));
        log(tag + "@x.vn", "DELETE", "ZZContract", now);
        repository.flush();

        Page<AuditLogDto> all = service.search(null, null, tag, null, null, 0, 20);
        assertEquals(3, all.getTotalElements());
        assertEquals("DELETE", all.getContent().get(0).action(), "newest first");

        assertEquals(2, service.search("ZZIssue", null, tag, null, null, 0, 20).getTotalElements());
        assertEquals(1, service.search("ZZIssue", "update", tag, null, null, 0, 20).getTotalElements());
        assertEquals(2, service.search(null, null, tag, LocalDate.of(2030, 5, 9), LocalDate.of(2030, 5, 10), 0, 20).getTotalElements());
        assertEquals(2, service.search(null, null, tag, null, null, 0, 2).getContent().size());
        assertTrue(service.entityNames().contains("ZZContract"));
    }

    @Test
    void rejectsUnknownAction() {
        assertThrows(IllegalArgumentException.class, () -> service.search(null, "EXPLODE", null, null, null, 0, 20));
    }
}
