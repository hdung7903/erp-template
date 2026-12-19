package com.hdung7903.erp.shared.audit;

import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@Transactional
class AuditLogControllerTest {

    @Autowired AuditLogController controller;
    @Autowired AuditLogRepository repository;

    @Test
    @WithMockUser(authorities = "ISSUE_CREATE")
    void nonAdminsAreDenied() {
        assertThrows(AccessDeniedException.class, () -> controller.search(null, null, null, null, null, 0, 20));
    }

    @Test
    @WithMockUser(authorities = "ADMIN_DASHBOARD")
    void filtersByEntityActionAndUserAndTreatsLikeWildcardsLiterally() {
        String tag = "audit-test-" + UUID.randomUUID();
        repository.save(AuditLog.builder().userEmail(tag + "@x.vn").action("UPDATE").entityName("ZzTestEntity").entityId(UUID.randomUUID()).build());
        repository.save(AuditLog.builder().userEmail(tag + "@x.vn").action("DELETE").entityName("ZzTestEntity").entityId(UUID.randomUUID()).build());
        repository.flush();

        assertEquals(2L, total(controller.search("ZzTestEntity", null, tag, null, null, 0, 20)));
        assertEquals(1L, total(controller.search("ZzTestEntity", "delete", null, null, null, 0, 20)));
        assertEquals(0L, total(controller.search("ZzTestEntity", null, "%", null, null, 0, 20)), "% must not match everything");
        assertEquals(2L, total(controller.search("ZzTestEntity", null, null, LocalDate.now(), LocalDate.now(), 0, 20)));
        assertEquals(0L, total(controller.search("ZzTestEntity", null, null, LocalDate.now().plusDays(1), null, 0, 20)));
        assertTrue(controller.entities().contains("ZzTestEntity"));
    }

    @SuppressWarnings("unchecked")
    private static long total(Map<String, Object> page) {
        assertTrue(((List<Object>) page.get("content")).size() <= 20);
        return (Long) page.get("totalElements");
    }
}
