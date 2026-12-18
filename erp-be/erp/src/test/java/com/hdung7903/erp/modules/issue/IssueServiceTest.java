package com.hdung7903.erp.modules.issue;

import com.hdung7903.erp.modules.issue.dto.CreateIssueRequest;
import com.hdung7903.erp.modules.issue.dto.IssueDto;
import com.hdung7903.erp.modules.issue.dto.UpdateIssueStatusRequest;
import com.hdung7903.erp.modules.issue.service.IssueService;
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
public class IssueServiceTest {

    @Autowired
    private IssueService issueService;

    @Autowired
    private ProjectService projectService;

    @Autowired
    private UserRepository userRepository;

    @Test
    public void testCreateIssueAndAutoKeyIncrement() {
        User user = userRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("No users found to act as creator"));

        // 1. Create project
        CreateProjectRequest projectRequest = CreateProjectRequest.builder()
                .name("Mobile App Develop")
                .projectKey("MOB")
                .methodology("SCRUM")
                .sprintCycle("2")
                .build();
        ProjectDto projectDto = projectService.createProject(projectRequest, user);

        // 2. Create 3 issues and verify sequence keys
        CreateIssueRequest issueRequest1 = CreateIssueRequest.builder()
                .projectId(projectDto.getId())
                .title("Design UI Wireframes")
                .issueType("TASK")
                .build();
        IssueDto issue1 = issueService.createIssue(issueRequest1, user);
        assertEquals("MOB-1", issue1.getIssueKey());

        CreateIssueRequest issueRequest2 = CreateIssueRequest.builder()
                .projectId(projectDto.getId())
                .title("Implement Authentication Screen")
                .issueType("STORY")
                .build();
        IssueDto issue2 = issueService.createIssue(issueRequest2, user);
        assertEquals("MOB-2", issue2.getIssueKey());

        CreateIssueRequest issueRequest3 = CreateIssueRequest.builder()
                .projectId(projectDto.getId())
                .title("Crash on launch bug")
                .issueType("BUG")
                .build();
        IssueDto issue3 = issueService.createIssue(issueRequest3, user);
        assertEquals("MOB-3", issue3.getIssueKey());

        // 3. Update status
        UpdateIssueStatusRequest statusRequest = UpdateIssueStatusRequest.builder()
                .status("IN_PROGRESS")
                .build();
        IssueDto updated = issueService.updateIssueStatus(issue3.getId(), statusRequest, user);
        assertEquals("IN_PROGRESS", updated.getStatus());
    }
}
