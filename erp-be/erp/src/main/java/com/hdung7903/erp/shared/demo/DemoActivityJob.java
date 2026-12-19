package com.hdung7903.erp.shared.demo;

import com.hdung7903.erp.modules.issue.dto.UpdateIssueStatusRequest;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.issue.service.IssueService;
import com.hdung7903.erp.modules.project.entity.Sprint;
import com.hdung7903.erp.modules.project.repository.SprintRepository;
import com.hdung7903.erp.modules.worklog.dto.CreateWorkLogRequest;
import com.hdung7903.erp.modules.worklog.repository.WorkLogRepository;
import com.hdung7903.erp.modules.worklog.service.WorkLogService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * Keeps the public demo looking alive: on working-day mornings and afternoons it moves a few
 * issues of the active sprints one step along the board and logs some hours for their assignees,
 * so dashboards, burndown and timesheets do not sit still between visits.
 * Goes through the normal services, so history, notifications and realtime events behave as usual.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.demo.enabled", havingValue = "true")
public class DemoActivityJob {

    private static final Map<String, String> NEXT = Map.of(
            "TODO", "IN_PROGRESS", "IN_PROGRESS", "IN_REVIEW", "IN_REVIEW", "DONE");
    private static final BigDecimal DAILY_CAP = new BigDecimal("6");
    private static final int BACKFILL_DAYS = 3;
    private static final int MAX_BACKFILL = 10;
    private static final String[] NOTES = {"Phát triển tính năng", "Sửa lỗi và kiểm thử", "Review code", "Họp và trao đổi yêu cầu"};

    private final SprintRepository sprintRepository;
    private final IssueRepository issueRepository;
    private final IssueService issueService;
    private final WorkLogService workLogService;
    private final WorkLogRepository workLogRepository;

    @Scheduled(cron = "${app.demo.activity-cron:0 30 9,14 * * MON-FRI}")
    public void run() {
        tick(new Random());
    }

    /** One round of activity. Returns how many issues moved, for tests. */
    public int tick(Random rnd) {
        List<Issue> open = new ArrayList<>();
        for (Sprint sprint : sprintRepository.findByStatusWithProject("ACTIVE")) {
            for (Issue issue : issueRepository.findBySprintId(sprint.getId())) {
                if (issue.getAssignee() != null && NEXT.containsKey(issue.getStatus())) open.add(issue);
            }
        }
        if (open.isEmpty()) {
            log.info("Demo activity: no open issues in active sprints");
            return 0;
        }
        List<Issue> open0 = List.copyOf(open);
        int moved = 0;
        for (int i = 0; i < 2 && !open.isEmpty(); i++) {
            Issue issue = open.remove(rnd.nextInt(open.size()));
            try {
                var actor = issue.getAssignee();
                issueService.updateIssueStatus(issue.getId(),
                        UpdateIssueStatusRequest.builder().status(NEXT.get(issue.getStatus())).build(), actor);
                moved++;
                logHours(issue, rnd);
            } catch (RuntimeException e) {
                log.warn("Demo activity skipped {}: {}", issue.getIssueKey(), e.getMessage());
            }
        }
        int filled = backfillRecentDays(open0, rnd);
        log.info("Demo activity: moved {} issues, backfilled {} worklogs", moved, filled);
        return moved;
    }

    /**
     * Fills recent working days (up to {@link #BACKFILL_DAYS} back) with a work log for assignees of
     * active-sprint issues that have no hours at all on that day. Idempotent (days with hours are skipped),
     * bounded ({@link #MAX_BACKFILL}) and goes through the service, so locked or approved timesheet weeks
     * and the 24h/day rule reject the entry and are simply skipped.
     */
    int backfillRecentDays(List<Issue> candidates, Random rnd) {
        Map<java.util.UUID, Issue> byUser = new LinkedHashMap<>();
        for (Issue i : candidates) byUser.putIfAbsent(i.getAssignee().getId(), i);
        int created = 0;
        LocalDate day = LocalDate.now();
        for (int back = 1, seen = 0; seen < BACKFILL_DAYS && back < 14; back++) {
            LocalDate d = day.minusDays(back);
            if (d.getDayOfWeek() == DayOfWeek.SATURDAY || d.getDayOfWeek() == DayOfWeek.SUNDAY) continue;
            seen++;
            for (Issue issue : byUser.values()) {
                if (created >= MAX_BACKFILL) return created;
                var user = issue.getAssignee();
                if (workLogRepository.sumHoursByUserAndDate(user.getId(), d).signum() > 0) continue;
                CreateWorkLogRequest req = new CreateWorkLogRequest();
                req.setWorkDate(d);
                req.setHours(new BigDecimal("0.5").multiply(BigDecimal.valueOf(8 + rnd.nextInt(5))));
                req.setDescription(NOTES[rnd.nextInt(NOTES.length)]);
                try {
                    workLogService.logWork(issue.getId(), req, user);
                    created++;
                } catch (RuntimeException e) {
                    log.debug("Demo backfill skipped {} on {}: {}", user.getEmail(), d, e.getMessage());
                }
            }
        }
        return created;
    }

    private void logHours(Issue issue, Random rnd) {
        LocalDate today = LocalDate.now();
        var user = issue.getAssignee();
        if (workLogRepository.sumHoursByUserAndDate(user.getId(), today).compareTo(DAILY_CAP) >= 0) return;
        CreateWorkLogRequest req = new CreateWorkLogRequest();
        req.setWorkDate(today);
        req.setHours(new BigDecimal("0.5").multiply(BigDecimal.valueOf(1 + rnd.nextInt(4))));
        req.setDescription(NOTES[rnd.nextInt(NOTES.length)]);
        workLogService.logWork(issue.getId(), req, user);
    }
}
