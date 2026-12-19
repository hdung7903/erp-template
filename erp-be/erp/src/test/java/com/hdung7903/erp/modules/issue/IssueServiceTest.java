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
    private com.hdung7903.erp.modules.issue.service.IssueRelationService relationService;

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

        var byTitle = issueService.searchIssues("LOGIN", p.getId(), null, null, null, null, null, 0, 20);
        assertEquals(1L, byTitle.get("totalElements"));
        var byKey = issueService.searchIssues("srch-2", p.getId(), null, null, null, null, null, 0, 20);
        assertEquals(1L, byKey.get("totalElements"));
        var byStatus = issueService.searchIssues(null, p.getId(), "DONE", null, null, null, null, 0, 20);
        assertEquals(1L, byStatus.get("totalElements"));
        var byType = issueService.searchIssues(null, p.getId(), null, "BUG", null, null, null, 0, 20);
        assertEquals(1L, byType.get("totalElements"));
        // "%" must match only the literal percent sign, not everything
        var wildcard = issueService.searchIssues("%", p.getId(), null, null, null, null, null, 0, 20);
        assertEquals(1L, wildcard.get("totalElements"));
        var capped = issueService.searchIssues(null, p.getId(), null, null, null, null, null, 0, 999);
        assertEquals(50, capped.get("size"));
    }

    @Test
    public void fullTextSearchMatchesPrefixesVietnameseAndDescriptionWithIndex() {
        User user = anyUser();
        ProjectDto p = newProject(user, "FTS");
        issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId())
                .title("Sửa lỗi đăng nhập").description("Người dùng không thể vào hệ thống").issueType("BUG").build(), user);
        issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId())
                .title("Export report").description("Generate quarterly PDF").issueType("TASK").build(), user);
        em.flush();
        em.clear();

        assertEquals(1L, issueService.searchIssues("đăng nhập", p.getId(), null, null, null, null, null, 0, 20).get("totalElements"));
        assertEquals(1L, issueService.searchIssues("hệ thống", p.getId(), null, null, null, null, null, 0, 20).get("totalElements"));
        assertEquals(1L, issueService.searchIssues("quart", p.getId(), null, null, null, null, null, 0, 20).get("totalElements"));
        assertEquals(0L, issueService.searchIssues("đăng report", p.getId(), null, null, null, null, null, 0, 20).get("totalElements"));
        // tsquery syntax characters must not break the query
        assertEquals(0L, issueService.searchIssues("a & | ! ( ' :*", p.getId(), null, null, null, null, null, 0, 20).get("totalElements"));
        // project visibility still applies
        assertEquals(0L, issueService.searchIssues("report", null, null, null, null, null, java.util.List.of(), 0, 20).get("totalElements"));

        Number idx = (Number) em.createNativeQuery(
                "select count(*) from pg_indexes where indexname = 'idx_issues_fts'").getSingleResult();
        assertEquals(1, idx.intValue());
    }

    @Test
    public void rankingMovesIssuesAndSubtasksAreValidated() {
        User user = anyUser();
        ProjectDto p = newProject(user, "RNK");
        IssueDto a = issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId()).title("A").backlog(true).build(), user);
        IssueDto b = issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId()).title("B").backlog(true).build(), user);
        IssueDto c = issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId()).title("C").backlog(true).build(), user);
        assertTrue(a.getRankValue() < b.getRankValue() && b.getRankValue() < c.getRankValue());

        issueService.rankIssue(c.getId(), a.getId());       // C before A
        em.flush(); em.clear();
        var order = issueService.getIssuesByProject(p.getId(), null, null, null).stream().map(IssueDto::getTitle).toList();
        assertEquals(java.util.List.of("C", "A", "B"), order);

        issueService.rankIssue(c.getId(), null);            // C to the end
        em.flush(); em.clear();
        order = issueService.getIssuesByProject(p.getId(), null, null, null).stream().map(IssueDto::getTitle).toList();
        assertEquals(java.util.List.of("A", "B", "C"), order);

        IssueDto sub = issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId()).title("sub").parentId(a.getId()).build(), user);
        assertEquals(a.getId(), sub.getParentId());
        assertThrows(IllegalArgumentException.class, () -> issueService.createIssue(
                CreateIssueRequest.builder().projectId(p.getId()).title("nested").parentId(sub.getId()).build(), user));
        em.flush(); em.clear();
        assertEquals(1, issueService.getSubtasks(a.getId()).size());
        assertEquals(1, issueService.getIssueDetail(a.getId()).getSubtaskCount());
    }

    @Test
    public void relationsAreDirectionalAndRejectCycles() {
        User user = anyUser();
        ProjectDto p = newProject(user, "REL");
        IssueDto a = issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId()).title("A").build(), user);
        IssueDto b = issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId()).title("B").build(), user);
        relationService.add(a.getId(), b.getId(), "BLOCKS");
        em.flush(); em.clear();
        assertEquals("BLOCKS", relationService.list(a.getId()).get(0).getType());
        assertEquals("BLOCKED_BY", relationService.list(b.getId()).get(0).getType());
        assertEquals(1, relationService.openBlockers(b.getId()).size());
        assertThrows(IllegalStateException.class, () -> relationService.add(a.getId(), b.getId(), "BLOCKS"));
        assertThrows(IllegalStateException.class, () -> relationService.add(b.getId(), a.getId(), "BLOCKS"));
        assertThrows(IllegalArgumentException.class, () -> relationService.add(a.getId(), a.getId(), "RELATES"));
        assertThrows(IllegalArgumentException.class, () -> relationService.add(a.getId(), b.getId(), "NOPE"));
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

    @Autowired
    private com.hdung7903.erp.modules.project.repository.SprintRepository sprintRepository;

    @Test
    public void createIssueRejectsSprintFromAnotherProject() {
        User user = anyUser();
        ProjectDto a = newProject(user, "SPA");
        ProjectDto b = newProject(user, "SPB");
        IssueDto inA = issueService.createIssue(CreateIssueRequest.builder()
                .projectId(a.getId()).title("A").issueType("TASK").build(), user);
        java.util.UUID sprintOfA = inA.getSprintId();
        assertNotNull(sprintOfA);

        assertThrows(IllegalArgumentException.class, () -> issueService.createIssue(CreateIssueRequest.builder()
                .projectId(b.getId()).sprintId(sprintOfA).title("B").issueType("TASK").build(), user));
    }

    @Test
    public void createIssueRejectsCompletedSprint() {
        User user = anyUser();
        ProjectDto p = newProject(user, "SPC");
        IssueDto first = issueService.createIssue(CreateIssueRequest.builder()
                .projectId(p.getId()).title("One").issueType("TASK").build(), user);
        var sprint = sprintRepository.findById(first.getSprintId()).orElseThrow();
        sprint.setStatus("COMPLETED");
        sprintRepository.saveAndFlush(sprint);

        assertThrows(IllegalStateException.class, () -> issueService.createIssue(CreateIssueRequest.builder()
                .projectId(p.getId()).sprintId(sprint.getId()).title("Two").issueType("TASK").build(), user));
    }

    @Test
    @SuppressWarnings("unchecked")
    public void fullTextSearchOrdersByRelevanceAndKeepsPagination() {
        User user = anyUser();
        ProjectDto p = newProject(user, "RNK");
        // created first, weak match (term once in a long description)
        issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId())
                .title("Housekeeping").description("misc notes about deploy and other things entirely").issueType("TASK").build(), user);
        // created last, strongest match (title + description repeat the term)
        IssueDto best = issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId())
                .title("Deploy deploy").description("deploy pipeline deploy").issueType("TASK").build(), user);
        // unrelated
        issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId())
                .title("Unrelated").issueType("TASK").build(), user);
        em.flush();
        em.clear();

        var ranked = issueService.searchIssues("deploy", p.getId(), null, null, null, null, null, 0, 20);
        var content = (java.util.List<IssueDto>) ranked.get("content");
        assertEquals(2L, ranked.get("totalElements"));
        assertEquals(best.getId(), content.get(0).getId());

        var page2 = issueService.searchIssues("deploy", p.getId(), null, null, null, null, null, 1, 1);
        assertEquals(2L, page2.get("totalElements"));
        assertEquals(1, ((java.util.List<IssueDto>) page2.get("content")).size());
        assertEquals("Housekeeping", ((java.util.List<IssueDto>) page2.get("content")).get(0).getTitle());

        // without a free-text query the default ordering (newest first) is unchanged
        var plain = (java.util.List<IssueDto>) issueService.searchIssues(null, p.getId(), null, null, null, null, null, 0, 20).get("content");
        assertEquals("Unrelated", plain.get(0).getTitle());
    }
}
