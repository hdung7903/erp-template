package com.hdung7903.erp.modules.report.service;

import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.entity.IssueStatusHistory;
import com.hdung7903.erp.modules.issue.repository.IssueStatusHistoryRepository;
import com.hdung7903.erp.modules.report.dto.CumulativeFlowDto;
import com.hdung7903.erp.modules.report.dto.CycleTimeDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.stream.Collectors;

/** Flow metrics derived from the issue status history. */
@Service
@RequiredArgsConstructor
public class FlowReportService {

    static final List<String> STATUSES = List.of("BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE");
    static final int MAX_DAYS = 180;

    private final IssueStatusHistoryRepository historyRepository;

    @Transactional(readOnly = true)
    public CumulativeFlowDto cumulativeFlow(UUID projectId, int days, LocalDate today) {
        int window = clamp(days);
        Map<UUID, List<IssueStatusHistory>> byIssue = group(projectId);

        List<CumulativeFlowDto.Point> points = new ArrayList<>();
        for (int i = window - 1; i >= 0; i--) {
            LocalDate day = today.minusDays(i);
            LocalDateTime endOfDay = day.plusDays(1).atStartOfDay();
            Map<String, Integer> counts = new LinkedHashMap<>();
            STATUSES.forEach(s -> counts.put(s, 0));
            for (List<IssueStatusHistory> rows : byIssue.values()) {
                String status = null;
                for (IssueStatusHistory h : rows) {
                    if (h.getChangedAt().isBefore(endOfDay)) status = h.getToStatus();
                    else break;
                }
                if (status != null) counts.merge(status, 1, Integer::sum);
            }
            points.add(CumulativeFlowDto.Point.builder().date(day.toString()).counts(counts).build());
        }
        return CumulativeFlowDto.builder().statuses(STATUSES).points(points).build();
    }

    @Transactional(readOnly = true)
    public CycleTimeDto cycleTime(UUID projectId, int days, LocalDate today) {
        int window = clamp(days);
        LocalDateTime since = today.minusDays(window - 1L).atStartOfDay();
        List<CycleTimeDto.Item> items = new ArrayList<>();

        for (List<IssueStatusHistory> rows : group(projectId).values()) {
            IssueStatusHistory last = rows.get(rows.size() - 1);
            if (!"DONE".equals(last.getToStatus()) || last.getChangedAt().isBefore(since)) continue;
            Issue issue = last.getIssue();
            LocalDateTime created = rows.get(0).getChangedAt();
            LocalDateTime started = rows.stream()
                    .filter(h -> "IN_PROGRESS".equals(h.getToStatus()) || "IN_REVIEW".equals(h.getToStatus()))
                    .map(IssueStatusHistory::getChangedAt).findFirst().orElse(null);
            items.add(CycleTimeDto.Item.builder().issueKey(issue.getIssueKey()).title(issue.getTitle())
                    .issueType(issue.getIssueType())
                    .cycleDays(started == null ? null : daysBetween(started, last.getChangedAt()))
                    .leadDays(daysBetween(created, last.getChangedAt()))
                    .doneAt(last.getChangedAt().toString()).build());
        }
        items.sort(Comparator.comparing(CycleTimeDto.Item::getDoneAt).reversed());

        Map<LocalDate, Integer> weekly = new TreeMap<>();
        for (CycleTimeDto.Item it : items) {
            LocalDate week = LocalDateTime.parse(it.getDoneAt()).toLocalDate()
                    .with(TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
            weekly.merge(week, 1, Integer::sum);
        }
        return CycleTimeDto.builder().days(window).completedCount(items.size())
                .cycleTime(stats(items.stream().map(CycleTimeDto.Item::getCycleDays).filter(Objects::nonNull).toList()))
                .leadTime(stats(items.stream().map(CycleTimeDto.Item::getLeadDays).toList()))
                .throughput(weekly.entrySet().stream()
                        .map(e -> CycleTimeDto.WeeklyThroughput.builder().weekStart(e.getKey().toString()).completed(e.getValue()).build())
                        .collect(Collectors.toList()))
                .items(items).build();
    }

    private Map<UUID, List<IssueStatusHistory>> group(UUID projectId) {
        Map<UUID, List<IssueStatusHistory>> map = new LinkedHashMap<>();
        for (IssueStatusHistory h : historyRepository.findByProject(projectId)) {
            map.computeIfAbsent(h.getIssue().getId(), k -> new ArrayList<>()).add(h);
        }
        return map;
    }

    static CycleTimeDto.Stats stats(List<Double> values) {
        if (values.isEmpty()) return CycleTimeDto.Stats.builder().build();
        List<Double> sorted = values.stream().sorted().toList();
        double avg = sorted.stream().mapToDouble(Double::doubleValue).average().orElse(0);
        return CycleTimeDto.Stats.builder().average(round(avg)).median(percentile(sorted, 50)).p85(percentile(sorted, 85)).build();
    }

    /** Nearest-rank percentile on an already sorted list. */
    static double percentile(List<Double> sorted, int p) {
        int rank = (int) Math.ceil(p / 100.0 * sorted.size());
        return round(sorted.get(Math.max(0, rank - 1)));
    }

    private static double daysBetween(LocalDateTime a, LocalDateTime b) {
        return round(Duration.between(a, b).toMinutes() / 1440.0);
    }

    private static double round(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private static int clamp(int days) {
        return Math.max(7, Math.min(MAX_DAYS, days));
    }
}
