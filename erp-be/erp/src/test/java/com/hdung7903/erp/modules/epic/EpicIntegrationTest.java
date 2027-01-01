package com.hdung7903.erp.modules.epic;

import com.hdung7903.erp.modules.epic.dto.CreateEpicRequest;
import com.hdung7903.erp.modules.epic.dto.EpicDto;
import com.hdung7903.erp.modules.epic.service.EpicService;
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

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class EpicIntegrationTest {

    @Autowired EpicService epicService;
    @Autowired IssueService issueService;
    @Autowired ProjectService projectService;
    @Autowired UserRepository userRepository;
    @Autowired jakarta.persistence.EntityManager em;

    private User user() {
        return userRepository.findAll().stream().findFirst().orElseThrow();
    }

    private ProjectDto project(User u, String key) {
        return projectService.createProject(CreateProjectRequest.builder()
                .name("Project " + key).projectKey(key).methodology("SCRUM").sprintCycle("2").build(), u);
    }

    private EpicDto epic(ProjectDto p, User u, String name) {
        CreateEpicRequest r = new CreateEpicRequest();
        r.setName(name);
        return epicService.create(p.getId(), r, u);
    }

    @Test
    void progressRollsUpIssuesAndStoryPoints() {
        User u = user();
        ProjectDto p = project(u, "EPR");
        EpicDto e = epic(p, u, "Checkout");
        assertEquals("EPR-E1", e.getEpicKey());
        assertEquals("EPR-E2", epic(p, u, "Search").getEpicKey());

        IssueDto a = issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId()).title("A")
                .issueType("STORY").storyPoints(5).epicId(e.getId()).build(), u);
        issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId()).title("B")
                .issueType("STORY").storyPoints(3).epicId(e.getId()).build(), u);
        issueService.createIssue(CreateIssueRequest.builder().projectId(p.getId()).title("C")
                .issueType("TASK").build(), u);
        issueService.updateIssueStatus(a.getId(), UpdateIssueStatusRequest.builder().status("DONE").build(), u);
        em.flush();
        em.clear();

        EpicDto checkout = epicService.list(p.getId()).stream().filter(x -> x.getId().equals(e.getId())).findFirst().orElseThrow();
        assertEquals(2, checkout.getIssueCount());
        assertEquals(1, checkout.getDoneIssueCount());
        assertEquals(8, checkout.getStoryPoints());
        assertEquals(5, checkout.getDoneStoryPoints());
        assertEquals("EPR-E1", issueService.getIssueDetail(a.getId()).getEpicKey());
    }

    @Test
    void issueCannotJoinEpicOfAnotherProjectAndDeleteDetaches() {
        User u = user();
        ProjectDto p1 = project(u, "EPA");
        ProjectDto p2 = project(u, "EPB");
        EpicDto foreign = epic(p2, u, "Other");
        assertThrows(IllegalArgumentException.class, () -> issueService.createIssue(CreateIssueRequest.builder()
                .projectId(p1.getId()).title("X").issueType("TASK").epicId(foreign.getId()).build(), u));

        EpicDto own = epic(p1, u, "Own");
        IssueDto i = issueService.createIssue(CreateIssueRequest.builder().projectId(p1.getId()).title("Y")
                .issueType("TASK").build(), u);
        UpdateIssueRequest assign = new UpdateIssueRequest();
        assign.setEpicId(own.getId());
        assertEquals(own.getEpicKey(), issueService.updateIssue(i.getId(), assign, u).getEpicKey());
        UpdateIssueRequest bad = new UpdateIssueRequest();
        bad.setEpicId(foreign.getId());
        assertThrows(IllegalArgumentException.class, () -> issueService.updateIssue(i.getId(), bad, u));

        epicService.assignIssues(own.getId(), List.of(i.getId()), u);
        epicService.delete(own.getId(), u);
        em.flush();
        em.clear();
        assertNull(issueService.getIssueDetail(i.getId()).getEpicId());
        assertTrue(epicService.list(p1.getId()).isEmpty());
    }
}
