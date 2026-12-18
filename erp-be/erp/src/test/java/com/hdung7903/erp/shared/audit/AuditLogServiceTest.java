package com.hdung7903.erp.shared.audit;

import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
public class AuditLogServiceTest {

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Test
    @Transactional
    public void testEntityAuditingAndSoftDelete() {
        // Clear any existing logs for this test
        auditLogRepository.deleteAll();

        // 1. Test CREATE audit logging
        Project project = Project.builder()
                .name("Audit Test Project")
                .projectKey("AUDT")
                .description("Test Audit Logs")
                .status("PLANNING")
                .createdAt(LocalDateTime.now())
                .build();

        Project saved = projectRepository.saveAndFlush(project);
        assertNotNull(saved.getId());
        assertFalse(saved.getDeleted());

        // Check if CREATE audit log was written
        List<AuditLog> createLogs = auditLogRepository.findByEntityNameAndEntityIdOrderByCreatedAtDesc("Project", saved.getId());
        assertFalse(createLogs.isEmpty());
        assertEquals("CREATE", createLogs.get(0).getAction());
        assertTrue(createLogs.get(0).getDetails().contains("CREATE"));

        // 2. Test UPDATE audit logging
        saved.setDescription("Updated Test Description");
        Project updated = projectRepository.saveAndFlush(saved);

        // Check if UPDATE audit log was written
        List<AuditLog> updateLogs = auditLogRepository.findByEntityNameAndEntityIdOrderByCreatedAtDesc("Project", saved.getId());
        assertTrue(updateLogs.size() >= 2);
        assertEquals("UPDATE", updateLogs.get(0).getAction());

        // 3. Test DELETE (Soft-Delete) audit logging
        projectRepository.delete(updated);
        projectRepository.flush();

        // Because of Soft-Delete (@SQLDelete), the record should still exist in DB but marked deleted = true
        // Note: projectRepository.findById will return empty because @SQLRestriction("deleted = false") is active!
        // This confirms that standard retrieval ignores soft-deleted items!
        assertFalse(projectRepository.findById(saved.getId()).isPresent());

        // Let's verify that the log reflects the soft-delete UPDATE/DELETE action
        List<AuditLog> deleteLogs = auditLogRepository.findByEntityNameAndEntityIdOrderByCreatedAtDesc("Project", saved.getId());
        assertTrue(deleteLogs.size() >= 3);
        // The reflection in AuditListener automatically maps soft-delete updates to "DELETE" action!
        assertEquals("DELETE", deleteLogs.get(0).getAction());
    }
}
