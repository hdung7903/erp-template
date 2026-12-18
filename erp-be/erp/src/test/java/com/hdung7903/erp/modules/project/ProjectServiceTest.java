package com.hdung7903.erp.modules.project;

import com.hdung7903.erp.modules.project.dto.CreateProjectRequest;
import com.hdung7903.erp.modules.project.dto.ProjectDto;
import com.hdung7903.erp.modules.project.service.ProjectService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
public class ProjectServiceTest {

    @Autowired
    private ProjectService projectService;

    @Autowired
    private UserRepository userRepository;

    @Test
    public void testCreateProjectSuccess() {
        User creator = userRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("No users found to act as creator"));

        CreateProjectRequest request = CreateProjectRequest.builder()
                .name("Hệ thống Quản lý ERP")
                .projectKey("ERPTEST")
                .description("Mô tả dự án test")
                .methodology("SCRUM")
                .sprintCycle("2")
                .build();

        ProjectDto dto = projectService.createProject(request, creator);

        assertNotNull(dto.getId());
        assertEquals("Hệ thống Quản lý ERP", dto.getName());
        assertEquals("ERPTEST", dto.getProjectKey());
        assertEquals("SCRUM", dto.getMethodology());
        assertEquals(1, dto.getMemberCount());
    }
}
