package com.hdung7903.erp.shared.demo;

import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.entity.ProjectMember;
import com.hdung7903.erp.modules.project.entity.Sprint;
import com.hdung7903.erp.modules.project.repository.ProjectMemberRepository;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.project.repository.SprintRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import com.hdung7903.erp.modules.worklog.repository.WorkLogRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest(properties = "app.demo.enabled=true")
@Transactional
class DemoActivityJobTest {

    @Autowired DemoActivityJob job;
    @Autowired ProjectRepository projectRepository;
    @Autowired SprintRepository sprintRepository;
    @Autowired IssueRepository issueRepository;
    @Autowired ProjectMemberRepository memberRepository;
    @Autowired UserRepository userRepository;
    @Autowired WorkLogRepository workLogRepository;
    @Autowired EntityManager em;

    @Test
    void movesAnIssueOneStepAndLogsHoursForItsAssignee() {
        var dev = userRepository.findByEmail("dev@hdung7903.id.vn").orElseThrow();
        LocalDate today = LocalDate.now();
        Project p = projectRepository.save(Project.builder().name("Activity test").projectKey("ACT" + (System.nanoTime() % 100000))
                .status("ACTIVE").methodology("SCRUM").startDate(today.minusWeeks(1)).endDate(today.plusWeeks(1)).build());
        memberRepository.save(ProjectMember.builder().project(p).user(dev).projectRole("DEVELOPER").build());
        Sprint s = sprintRepository.save(Sprint.builder().project(p).name("S1").goal("g")
                .startDate(today.minusDays(3).atStartOfDay()).endDate(today.plusDays(3).atTime(23, 59)).status("ACTIVE").build());
        Issue issue = issueRepository.save(Issue.builder().project(p).sprint(s).issueKey(p.getProjectKey() + "-1")
                .title("t").issueType("TASK").status("TODO").reporter(dev).assignee(dev).build());
        // Close every other active sprint (rolled back with the test) so the job can only pick our issue.
        em.createNativeQuery("UPDATE sprints SET status = 'COMPLETED' WHERE id <> :id AND status = 'ACTIVE'")
                .setParameter("id", s.getId()).executeUpdate();
        em.flush();
        long logsBefore = workLogRepository.count();

        int moved = job.tick(new Random(1));
        em.flush();
        em.clear();

        assertEquals(1, moved);
        assertEquals("IN_PROGRESS", issueRepository.findById(issue.getId()).orElseThrow().getStatus());
        assertEquals(true, workLogRepository.count() > logsBefore);
        var history = em.createNativeQuery("SELECT count(*) FROM issue_status_history WHERE issue_id = :id")
                .setParameter("id", issue.getId()).getSingleResult();
        assertEquals(true, ((Number) history).longValue() >= 1);
    }

    @Test
    void backfillIsIdempotentAndBounded() {
        var dev = userRepository.findByEmail("dev@hdung7903.id.vn").orElseThrow();
        LocalDate today = LocalDate.now();
        Project p = projectRepository.save(Project.builder().name("Backfill test").projectKey("BF" + (System.nanoTime() % 100000))
                .status("ACTIVE").methodology("SCRUM").startDate(today.minusWeeks(1)).endDate(today.plusWeeks(1)).build());
        memberRepository.save(ProjectMember.builder().project(p).user(dev).projectRole("DEVELOPER").build());
        Issue issue = issueRepository.save(Issue.builder().project(p).issueKey(p.getProjectKey() + "-1")
                .title("t").issueType("TASK").status("TODO").reporter(dev).assignee(dev).build());
        em.flush();

        int first = job.backfillRecentDays(java.util.List.of(issue), new Random(2));
        em.flush();
        int second = job.backfillRecentDays(java.util.List.of(issue), new Random(3));

        assertEquals(true, first <= 3);
        assertEquals(0, second);
    }
}
