package com.hdung7903.erp.modules.worklog.service;

import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.entity.ProjectMember;
import com.hdung7903.erp.modules.project.repository.ProjectMemberRepository;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.user.entity.JobLevel;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.worklog.dto.CreateWorkLogRequest;
import com.hdung7903.erp.modules.worklog.dto.TimesheetDto;
import com.hdung7903.erp.modules.worklog.dto.WorkLogDto;
import com.hdung7903.erp.modules.worklog.entity.WorkLog;
import com.hdung7903.erp.modules.worklog.repository.WorkLogRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WorkLogServiceTest {

    @Mock private WorkLogRepository workLogRepository;
    @Mock private IssueRepository issueRepository;
    @Mock private ProjectRepository projectRepository;
    @Mock private ProjectMemberRepository projectMemberRepository;
    @Mock com.hdung7903.erp.modules.worklog.repository.TimesheetSubmissionRepository submissionRepository;

    @Mock com.hdung7903.erp.shared.audit.AuditLogService auditLogService;

    @InjectMocks private WorkLogService service;

    private Project project;
    private Issue issue;
    private User dev;
    private User pm;

    @BeforeEach
    void setUp() {
        project = Project.builder().id(UUID.randomUUID()).projectKey("HDW").name("Workspace").build();
        dev = User.builder().id(UUID.randomUUID()).fullName("Dev")
                .level(JobLevel.builder().name("Senior").hourlyRate(BigDecimal.valueOf(300_000)).build()).build();
        pm = User.builder().id(UUID.randomUUID()).fullName("PM").build();
        issue = Issue.builder().id(UUID.randomUUID()).issueKey("HDW-1").title("Login").project(project).assignee(dev).build();
    }

    private static CreateWorkLogRequest request(String hours, LocalDate date) {
        CreateWorkLogRequest r = new CreateWorkLogRequest();
        r.setHours(new BigDecimal(hours));
        r.setWorkDate(date);
        r.setDescription("  pair programming ");
        return r;
    }

    @Test
    void logWork_byAssignee_savesAndSyncsActualHours() {
        LocalDate today = LocalDate.now();
        when(issueRepository.findById(issue.getId())).thenReturn(Optional.of(issue));
        when(projectMemberRepository.existsByProjectIdAndUserId(project.getId(), dev.getId())).thenReturn(false);
        when(workLogRepository.sumHoursByUserAndDate(dev.getId(), today)).thenReturn(BigDecimal.valueOf(4));
        when(workLogRepository.save(any(WorkLog.class))).thenAnswer(inv -> {
            WorkLog w = inv.getArgument(0);
            w.setId(UUID.randomUUID());
            return w;
        });
        when(workLogRepository.sumHoursByIssueId(issue.getId())).thenReturn(new BigDecimal("6.5"));

        WorkLogDto dto = service.logWork(issue.getId(), request("2.5", today), dev);

        assertThat(dto.getHours()).isEqualByComparingTo("2.5");
        assertThat(dto.getDescription()).isEqualTo("pair programming");
        assertThat(dto.getIssueKey()).isEqualTo("HDW-1");
        assertThat(issue.getActualHours()).isEqualByComparingTo("6.5");
        verify(issueRepository).save(issue);
    }


    @Test
    void logWork_inSubmittedWeek_isRejected() {
        LocalDate today = LocalDate.now();
        when(issueRepository.findById(issue.getId())).thenReturn(Optional.of(issue));
        when(projectMemberRepository.existsByProjectIdAndUserId(project.getId(), dev.getId())).thenReturn(true);
        when(submissionRepository.existsByUserIdAndWeekStartAndStatusIn(eq(dev.getId()), any(), any())).thenReturn(true);

        assertThatThrownBy(() -> service.logWork(issue.getId(), request("2", today), dev))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("đã được nộp hoặc duyệt");
        verify(workLogRepository, never()).save(any());
    }
    @Test
    void logWork_nonMember_isDenied() {
        User outsider = User.builder().id(UUID.randomUUID()).build();
        when(issueRepository.findById(issue.getId())).thenReturn(Optional.of(issue));
        when(projectMemberRepository.existsByProjectIdAndUserId(project.getId(), outsider.getId())).thenReturn(false);

        assertThatThrownBy(() -> service.logWork(issue.getId(), request("1", LocalDate.now()), outsider))
                .isInstanceOf(AccessDeniedException.class);
        verify(workLogRepository, never()).save(any());
    }

    @Test
    void logWork_exceeding24hPerDay_isRejected() {
        LocalDate today = LocalDate.now();
        when(issueRepository.findById(issue.getId())).thenReturn(Optional.of(issue));
        when(workLogRepository.sumHoursByUserAndDate(dev.getId(), today)).thenReturn(BigDecimal.valueOf(22));

        assertThatThrownBy(() -> service.logWork(issue.getId(), request("3", today), dev))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("24");
    }

    @Test
    void deleteWorkLog_ofAnotherUser_requiresManagePermission() {
        WorkLog log = WorkLog.builder().id(UUID.randomUUID()).user(dev).issue(issue).workDate(java.time.LocalDate.now()).hours(BigDecimal.ONE).build();
        when(workLogRepository.findById(log.getId())).thenReturn(Optional.of(log));

        assertThatThrownBy(() -> service.deleteWorkLog(log.getId(), pm, false))
                .isInstanceOf(AccessDeniedException.class);

        when(workLogRepository.sumHoursByIssueId(issue.getId())).thenReturn(BigDecimal.ZERO);
        service.deleteWorkLog(log.getId(), pm, true);
        verify(workLogRepository).delete(log);
        assertThat(issue.getActualHours()).isEqualByComparingTo("0");
    }

    @Test
    void deleteWorkLog_writesAuditLogWithActorOwnerHoursIssueAndDate() {
        pm.setEmail("pm@x.io");
        dev.setEmail("dev@x.io");
        LocalDate date = LocalDate.of(2026, 3, 4);
        WorkLog log = WorkLog.builder().id(UUID.randomUUID()).user(dev).issue(issue).workDate(date).hours(new BigDecimal("2.50")).build();
        when(workLogRepository.findById(log.getId())).thenReturn(Optional.of(log));
        when(workLogRepository.sumHoursByIssueId(issue.getId())).thenReturn(BigDecimal.ZERO);

        service.deleteWorkLog(log.getId(), pm, true);

        org.mockito.ArgumentCaptor<String> details = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(auditLogService).saveLog(eq(pm.getId()), eq("pm@x.io"), eq("DELETE_WORKLOG"), eq("WorkLog"), eq(log.getId()), details.capture());
        assertThat(details.getValue()).contains("pm@x.io", "dev@x.io", "2.5", "HDW-1", "2026-03-04");
    }

    @Test
    void deleteWorkLog_denied_writesNoAuditLog() {
        WorkLog log = WorkLog.builder().id(UUID.randomUUID()).user(dev).issue(issue).workDate(LocalDate.now()).hours(BigDecimal.ONE).build();
        when(workLogRepository.findById(log.getId())).thenReturn(Optional.of(log));
        assertThatThrownBy(() -> service.deleteWorkLog(log.getId(), pm, false)).isInstanceOf(AccessDeniedException.class);
        verifyNoInteractions(auditLogService);
    }

    @Test
    void projectIdOfWorkLog_resolvesThroughIssue() {
        WorkLog log = WorkLog.builder().id(UUID.randomUUID()).user(dev).issue(issue).workDate(LocalDate.now()).hours(BigDecimal.ONE).build();
        when(workLogRepository.findById(log.getId())).thenReturn(Optional.of(log));
        assertThat(service.projectIdOfWorkLog(log.getId())).isEqualTo(project.getId());
    }

    @Test
    void projectTimesheet_aggregatesHoursAndCost() {
        LocalDate from = LocalDate.of(2026, 12, 14);
        LocalDate to = LocalDate.of(2026, 12, 18);
        when(projectRepository.existsById(project.getId())).thenReturn(true);
        when(workLogRepository.findByProjectInRange(project.getId(), from, to)).thenReturn(List.of(
                WorkLog.builder().id(UUID.randomUUID()).issue(issue).user(dev).workDate(from).hours(new BigDecimal("3")).build(),
                WorkLog.builder().id(UUID.randomUUID()).issue(issue).user(dev).workDate(from.plusDays(1)).hours(new BigDecimal("5")).build()
        ));

        TimesheetDto ts = service.getProjectTimesheet(project.getId(), from, to, pm, true);

        assertThat(ts.getTotalHours()).isEqualByComparingTo("8");
        assertThat(ts.getTotalCost()).isEqualByComparingTo("2400000");
        assertThat(ts.getHoursByDate()).hasSize(5);
        assertThat(ts.getHoursByDate().get(from)).isEqualByComparingTo("3");
        assertThat(ts.getMembers()).singleElement()
                .satisfies(m -> assertThat(m.getCost()).isEqualByComparingTo("2400000"));
    }

    @Test
    void projectTimesheet_regularMember_isDenied() {
        when(projectRepository.existsById(project.getId())).thenReturn(true);
        when(projectMemberRepository.findByProjectId(project.getId())).thenReturn(List.of(
                ProjectMember.builder().user(dev).projectRole("DEVELOPER").build()));

        assertThatThrownBy(() -> service.getProjectTimesheet(project.getId(), LocalDate.now().minusDays(7), LocalDate.now(), dev, false))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void timesheet_invalidRange_isRejected() {
        assertThatThrownBy(() -> service.getMyTimesheet(dev, LocalDate.now(), LocalDate.now().minusDays(1)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.getMyTimesheet(dev, LocalDate.now().minusDays(200), LocalDate.now()))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
