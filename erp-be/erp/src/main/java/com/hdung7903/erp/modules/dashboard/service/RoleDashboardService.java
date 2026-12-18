package com.hdung7903.erp.modules.dashboard.service;

import com.hdung7903.erp.modules.billing.entity.ContractMilestone;
import com.hdung7903.erp.modules.billing.repository.ContractMilestoneRepository;
import com.hdung7903.erp.modules.dashboard.dto.ManagerInsightsDto;
import com.hdung7903.erp.modules.dashboard.dto.MyWorkDto;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.entity.Sprint;
import com.hdung7903.erp.modules.project.repository.SprintRepository;
import com.hdung7903.erp.modules.resource.dto.UtilizationDto;
import com.hdung7903.erp.modules.resource.service.ResourceService;
import com.hdung7903.erp.modules.worklog.entity.WorkLog;
import com.hdung7903.erp.modules.worklog.repository.WorkLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

/** Role-specific dashboard widgets: personal workload for everyone, delivery health for managers. */
@Service
@RequiredArgsConstructor
public class RoleDashboardService {

    static final int WEEKLY_TARGET_HOURS = 40;
    private static final Map<String, Integer> PRIORITY_RANK = Map.of("CRITICAL", 0, "HIGH", 1, "MEDIUM", 2, "LOW", 3);

    private final IssueRepository issueRepository;
    private final WorkLogRepository workLogRepository;
    private final SprintRepository sprintRepository;
    private final ResourceService resourceService;
    private final ContractMilestoneRepository milestoneRepository;

    @Transactional(readOnly = true)
    public MyWorkDto myWork(UUID userId, LocalDate today) {
        LocalDate monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        BigDecimal hours = workLogRepository.findByUserInRange(userId, monday, today).stream()
                .map(WorkLog::getHours).reduce(BigDecimal.ZERO, BigDecimal::add);

        List<MyWorkDto.Item> items = issueRepository.findOpenByAssignee(userId).stream()
                .map(i -> toItem(i, today))
                .sorted(Comparator.comparing(MyWorkDto.Item::isOverdue).reversed()
                        .thenComparing(i -> PRIORITY_RANK.getOrDefault(i.getPriority(), 9))
                        .thenComparing(i -> i.getDueDate() == null ? LocalDate.MAX : i.getDueDate()))
                .toList();
        return MyWorkDto.builder().hoursThisWeek(hours).targetHours(WEEKLY_TARGET_HOURS)
                .overdueCount((int) items.stream().filter(MyWorkDto.Item::isOverdue).count())
                .openIssues(items.stream().limit(10).toList()).build();
    }

    @Transactional(readOnly = true)
    public ManagerInsightsDto managerInsights(boolean canViewResources, boolean canViewBilling, LocalDate today) {
        List<ManagerInsightsDto.SprintHealth> sprints = new ArrayList<>();
        for (Sprint s : sprintRepository.findByStatusWithProject("ACTIVE")) {
            List<Issue> issues = issueRepository.findBySprintId(s.getId());
            int total = issues.stream().mapToInt(i -> i.getStoryPoints() == null ? 0 : i.getStoryPoints()).sum();
            int done = issues.stream().filter(i -> "DONE".equals(i.getStatus()))
                    .mapToInt(i -> i.getStoryPoints() == null ? 0 : i.getStoryPoints()).sum();
            int pct = total == 0 ? 0 : (int) Math.round(done * 100.0 / total);
            LocalDate start = s.getStartDate() != null ? s.getStartDate().toLocalDate() : today;
            LocalDate end = s.getEndDate() != null ? s.getEndDate().toLocalDate() : start.plusDays(14);
            long length = Math.max(1, ChronoUnit.DAYS.between(start, end));
            long elapsed = Math.min(length, Math.max(0, ChronoUnit.DAYS.between(start, today)));
            int expectedPct = (int) Math.round(elapsed * 100.0 / length);
            sprints.add(ManagerInsightsDto.SprintHealth.builder().projectKey(s.getProject().getProjectKey())
                    .sprintName(s.getName()).totalPoints(total).donePoints(done).percentDone(pct)
                    .daysLeft(Math.max(0, ChronoUnit.DAYS.between(today, end)))
                    .atRisk(total > 0 && pct + 15 < expectedPct).build());
        }
        sprints.sort(Comparator.comparing(ManagerInsightsDto.SprintHealth::getProjectKey));

        Integer overbooked = null;
        if (canViewResources) {
            overbooked = (int) resourceService.utilization(today, 1).getRows().stream()
                    .filter(r -> r.getCells().stream().anyMatch(UtilizationDto.Cell::isOverbooked)).count();
        }
        BigDecimal outstanding = null;
        if (canViewBilling) {
            outstanding = milestoneRepository.findAll().stream().filter(m -> "INVOICED".equals(m.getStatus()))
                    .map(ContractMilestone::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        }
        return ManagerInsightsDto.builder().activeSprints(sprints).overbookedPeople(overbooked)
                .outstandingInvoices(outstanding).build();
    }

    private MyWorkDto.Item toItem(Issue i, LocalDate today) {
        return MyWorkDto.Item.builder().id(i.getId()).issueKey(i.getIssueKey()).projectKey(i.getProject().getProjectKey())
                .title(i.getTitle()).status(i.getStatus()).priority(i.getPriority()).dueDate(i.getDueDate())
                .overdue(i.getDueDate() != null && i.getDueDate().isBefore(today)).build();
    }
}
