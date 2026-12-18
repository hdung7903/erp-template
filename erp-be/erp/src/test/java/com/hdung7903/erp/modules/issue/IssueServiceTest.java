package com.hdung7903.erp.modules.issue;

import com.hdung7903.erp.modules.issue.dto.CreateIssueRequest;
import com.hdung7903.erp.modules.issue.dto.IssueDto;
import com.hdung7903.erp.modules.issue.dto.UpdateIssueRequest;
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
    private jakarta.persistence.EntityManager em;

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

    @Test
    @SuppressWarnings("unchecked")
    public void searchFiltersByTextStatusAndTreatsWildcardsLiterally() {
        User user = anyUser();
        ProjectDto p = newProject(user, "SRCH");
        issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId())
                .title("Fix login crash").issueType("BUG").build(), user);
        IssueDto b = issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId())
                .title("Add 100% coverage report").issueType("TASK").build(), user);
        issueService.updateIssueStatus(b.getId(), UpdateIssueStatusRequest.builder().status("DONE").build(), user);
        em.flush();
        em.clear();

        var byTitle = issueService.searchIssues("LOGIN", p.getId(), null, null, null, null, 0, 20);
        assertEquals(1L, byTitle.get("totalElements"));
        var byKey = issueService.searchIssues("srch-2", p.getId(), null, null, null, null, 0, 20);
        assertEquals(1L, byKey.get("totalElements"));
        var byStatus = issueService.searchIssues(null, p.getId(), "DONE", null, null, null, 0, 20);
        assertEquals(1L, byStatus.get("totalElements"));
        var byType = issueService.searchIssues(null, p.getId(), null, "BUG", null, null, 0, 20);
        assertEquals(1L, byType.get("totalElements"));
        // "%" must match only the literal percent sign, not everything
        var wildcard = issueService.searchIssues("%", p.getId(), null, null, null, null, 0, 20);
        assertEquals(1L, wildcard.get("totalElements"));
        var capped = issueService.searchIssues(null, p.getId(), null, null, null, null, 0, 999);
        assertEquals(50, capped.get("size"));
    }

    private ProjectDto newProject(User user, String key) {
        return projectService.createProject(CreateProjectRequest.builder()
                .name("Project " + key).projectKey(key).methodology("SCRUM").sprintCycle("2").build(), user);
    }

    private User anyUser() {
        return userRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("No users found to act as creator"));
    }

    @Test
    public void newIssueGoesToActiveSprintUnlessBacklogRequested() {
        User user = anyUser();
        ProjectDto project = newProject(user, "BKL");

        IssueDto inSprint = issueService.createIssue(CreateIssueRequest.builder()
                .projectId(project.getId()).title("Goes to sprint").issueType("TASK").build(), user);
        assertNotNull(inSprint.getSprintId());

        IssueDto inBacklog = issueService.createIssue(CreateIssueRequest.builder()
                .projectId(project.getId()).title("Goes to backlog").issueType("TASK").backlog(true).build(), user);
        assertNull(inBacklog.getSprintId());
        assertEquals("Backlog", inBacklog.getSprintName());
    }

    @Test
    public void issueCanBeMovedBetweenSprintAndBacklog() {
        User user = anyUser();
        ProjectDto project = newProject(user, "MOV");
        IssueDto issue = issueService.createIssue(CreateIssueRequest.builder()
                .projectId(project.getId()).title("Movable").issueType("STORY").build(), user);
        assertNotNull(issue.getSprintId());

        UpdateIssueRequest toBacklog = new UpdateIssueRequest();
        toBacklog.setClearSprint(true);
        assertNull(issueService.updateIssue(issue.getId(), toBacklog, user).getSprintId());

        UpdateIssueRequest back = new UpdateIssueRequest();
        back.setSprintId(issue.getSprintId());
        back.setTitle("  Renamed  ");
        IssueDto moved = issueService.updateIssue(issue.getId(), back, user);
        assertEquals(issue.getSprintId(), moved.getSprintId());
        assertEquals("Renamed", moved.getTitle());
    }

    @Test
    public void issueKeyIsNotReusedAfterDeletion() {
        User user = anyUser();
        ProjectDto project = newProject(user, "DEL");
        IssueDto first = issueService.createIssue(CreateIssueRequest.builder()
                .projectId(project.getId()).title("One").issueType("TASK").build(), user);
        IssueDto second = issueService.createIssue(CreateIssueRequest.builder()
                .projectId(project.getId()).title("Two").issueType("TASK").build(), user);
        assertEquals("DEL-2", second.getIssueKey());

        em.flush(); // each request is its own transaction in production: history is not in the session
        em.clear();
        issueService.deleteIssue(second.getId(), user, true);

        IssueDto third = issueService.createIssue(CreateIssueRequest.builder()
                .projectId(project.getId()).title("Three").issueType("TASK").build(), user);
        assertEquals("DEL-3", third.getIssueKey());
        assertNotEquals(first.getIssueKey(), third.getIssueKey());
    }

    @Test
    public void invalidStatusIsRejected() {
        User user = anyUser();
        ProjectDto project = newProject(user, "STS");
        IssueDto issue = issueService.createIssue(CreateIssueRequest.builder()
                .projectId(project.getId()).title("Status").issueType("TASK").build(), user);
        assertThrows(IllegalArgumentException.class, () -> issueService.updateIssueStatus(
                issue.getId(), UpdateIssueStatusRequest.builder().status("NONSENSE").build(), user));
    }
}
