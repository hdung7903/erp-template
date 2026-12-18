package com.hdung7903.erp.modules.dashboard;

import com.hdung7903.erp.modules.billing.entity.ContractMilestone;
import com.hdung7903.erp.modules.billing.repository.ContractMilestoneRepository;
import com.hdung7903.erp.modules.dashboard.dto.ManagerInsightsDto;
import com.hdung7903.erp.modules.dashboard.dto.MyWorkDto;
import com.hdung7903.erp.modules.dashboard.service.RoleDashboardService;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.entity.Sprint;
import com.hdung7903.erp.modules.project.repository.SprintRepository;
import com.hdung7903.erp.modules.resource.service.ResourceService;
import com.hdung7903.erp.modules.worklog.entity.WorkLog;
import com.hdung7903.erp.modules.worklog.repository.WorkLogRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RoleDashboardServiceTest {

    // Wednesday
    static final LocalDate TODAY = LocalDate.of(2030, 1, 9);

    @Mock IssueRepository issueRepository;
    @Mock WorkLogRepository workLogRepository;
    @Mock SprintRepository sprintRepository;
    @Mock ResourceService resourceService;
    @Mock ContractMilestoneRepository milestoneRepository;
    @InjectMocks RoleDashboardService service;

    private Issue issue(String key, String priority, LocalDate due, int points, String status, Project p) {
        return Issue.builder().id(UUID.randomUUID()).issueKey(key).title(key).priority(priority).dueDate(due)
                .storyPoints(points).status(status).project(p).build();
    }

    @Test
    void myWorkSortsOverdueFirstThenPriorityAndSumsWeekHours() {
        UUID me = UUID.randomUUID();
        Project p = Project.builder().projectKey("HDW").build();
        when(issueRepository.findOpenByAssignee(me)).thenReturn(List.of(
                issue("A", "LOW", null, 1, "TODO", p),
                issue("B", "HIGH", null, 1, "TODO", p),
                issue("C", "LOW", TODAY.minusDays(1), 1, "IN_PROGRESS", p)));
        when(workLogRepository.findByUserInRange(any(), any(), any())).thenReturn(List.of(
                WorkLog.builder().hours(BigDecimal.valueOf(6)).build(), WorkLog.builder().hours(BigDecimal.valueOf(7.5)).build()));

        MyWorkDto dto = service.myWork(me, TODAY);

        assertEquals(List.of("C", "B", "A"), dto.getOpenIssues().stream().map(MyWorkDto.Item::getIssueKey).toList());
        assertEquals(1, dto.getOverdueCount());
        assertEquals(0, new BigDecimal("13.5").compareTo(dto.getHoursThisWeek()));
    }

    @Test
    void sprintBehindScheduleIsAtRisk() {
        Project p = Project.builder().projectKey("HDW").build();
        Sprint s = Sprint.builder().id(UUID.randomUUID()).project(p).name("S1").status("ACTIVE")
                .startDate(TODAY.minusDays(10).atStartOfDay()).endDate(TODAY.plusDays(4).atStartOfDay()).build();
        when(sprintRepository.findByStatusWithProject("ACTIVE")).thenReturn(List.of(s));
        when(issueRepository.findBySprintId(s.getId())).thenReturn(List.of(
                issue("A", "LOW", null, 5, "DONE", p), issue("B", "LOW", null, 15, "TODO", p)));

        ManagerInsightsDto dto = service.managerInsights(false, false, TODAY);

        ManagerInsightsDto.SprintHealth h = dto.getActiveSprints().get(0);
        assertEquals(25, h.getPercentDone());
        assertEquals(4, h.getDaysLeft());
        assertTrue(h.isAtRisk());
        assertNull(dto.getOverbookedPeople());
        assertNull(dto.getOutstandingInvoices());
    }

    @Test
    void outstandingCountsOnlyInvoicedMilestones() {
        when(sprintRepository.findByStatusWithProject("ACTIVE")).thenReturn(List.of());
        when(milestoneRepository.findAll()).thenReturn(List.of(
                ContractMilestone.builder().amount(BigDecimal.valueOf(100)).status("INVOICED").build(),
                ContractMilestone.builder().amount(BigDecimal.valueOf(50)).status("PAID").build(),
                ContractMilestone.builder().amount(BigDecimal.valueOf(30)).status("PLANNED").build()));
        ManagerInsightsDto dto = service.managerInsights(false, true, TODAY);
        assertEquals(0, BigDecimal.valueOf(100).compareTo(dto.getOutstandingInvoices()));
    }
}
