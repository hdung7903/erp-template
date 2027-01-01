package com.hdung7903.erp.modules.project.service;

import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.dto.BurndownResponse;
import com.hdung7903.erp.modules.project.dto.SprintDto;
import com.hdung7903.erp.modules.project.dto.SprintReportDto;
import com.hdung7903.erp.modules.project.entity.SprintIssueSnapshot;
import com.hdung7903.erp.modules.project.repository.SprintIssueSnapshotRepository;
import com.hdung7903.erp.modules.project.dto.VelocityPointDto;
import com.hdung7903.erp.modules.project.entity.Sprint;
import com.hdung7903.erp.modules.project.repository.SprintRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SprintReportService {

    private static final String DONE = "DONE";
    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final DateTimeFormatter LABEL_FMT = DateTimeFormatter.ofPattern("dd/MM");

    private final SprintRepository sprintRepository;
    private final IssueRepository issueRepository;
    private final SprintIssueSnapshotRepository snapshotRepository;

    private int points(Issue issue) {
        return issue.getStoryPoints() != null ? issue.getStoryPoints() : 0;
    }

    @Transactional(readOnly = true)
    public List<SprintDto> getSprints(UUID projectId) {
        List<Sprint> sprints = sprintRepository.findByProjectId(projectId);
        sprints.sort(Comparator.comparing(s -> s.getStartDate() != null ? s.getStartDate() : LocalDateTime.MIN));
        return sprints.stream().map(this::mapSprint).collect(Collectors.toList());
    }

    SprintDto mapSprint(Sprint sprint) {
        List<Issue> issues = issueRepository.findBySprintId(sprint.getId());
        int totalPoints = issues.stream().mapToInt(this::points).sum();
        int completedPoints = issues.stream().filter(i -> DONE.equals(i.getStatus())).mapToInt(this::points).sum();
        return SprintDto.builder()
                .id(sprint.getId())
                .projectId(sprint.getProject() != null ? sprint.getProject().getId() : null)
                .name(sprint.getName())
                .goal(sprint.getGoal())
                .startDate(sprint.getStartDate())
                .endDate(sprint.getEndDate())
                .status(sprint.getStatus())
                .totalIssues(issues.size())
                .totalPoints(totalPoints)
                .completedPoints(completedPoints)
                .capacityPoints(sprint.getCapacityPoints())
                .committedPoints(sprint.getCommittedPoints())
                .build();
    }

    @Transactional(readOnly = true)
    public UUID projectIdOfSprint(UUID sprintId) {
        return sprintRepository.findById(sprintId)
                .orElseThrow(() -> new NoSuchElementException("Sprint không tồn tại."))
                .getProject().getId();
    }

    /**
     * Burndown chart for a sprint.
     * Ideal line decreases linearly from total points (start) to 0 (end).
     * Actual remaining is derived from issues marked DONE, using their updatedAt timestamp
     * as the completion moment. Future dates have null actual so the line stops at today.
     */
    @Transactional(readOnly = true)
    public BurndownResponse getBurndown(UUID sprintId) {
        Sprint sprint = sprintRepository.findById(sprintId)
                .orElseThrow(() -> new NoSuchElementException("Sprint không tồn tại."));

        List<Issue> issues = issueRepository.findBySprintId(sprintId);
        int totalPoints = issues.stream().mapToInt(this::points).sum();

        LocalDate start = (sprint.getStartDate() != null ? sprint.getStartDate() : LocalDateTime.now()).toLocalDate();
        LocalDate end = (sprint.getEndDate() != null ? sprint.getEndDate() : start.plusDays(14).atStartOfDay()).toLocalDate();
        if (end.isBefore(start)) {
            end = start;
        }
        long totalDays = ChronoUnit.DAYS.between(start, end);
        if (totalDays <= 0) {
            totalDays = 1;
        }
        LocalDate today = LocalDate.now();

        List<BurndownResponse.Point> points = new ArrayList<>();
        for (long d = 0; d <= totalDays; d++) {
            LocalDate day = start.plusDays(d);
            double ideal = totalPoints - ((double) totalPoints * d / totalDays);

            Double actual = null;
            if (!day.isAfter(today)) {
                final LocalDate cutoff = day;
                int completedByDay = issues.stream()
                        .filter(i -> DONE.equals(i.getStatus()))
                        .filter(i -> i.getUpdatedAt() != null && !i.getUpdatedAt().toLocalDate().isAfter(cutoff))
                        .mapToInt(this::points)
                        .sum();
                actual = (double) (totalPoints - completedByDay);
            }

            points.add(BurndownResponse.Point.builder()
                    .date(day.format(DAY_FMT))
                    .label(day.format(LABEL_FMT))
                    .ideal(Math.round(ideal * 10.0) / 10.0)
                    .actual(actual)
                    .build());
        }

        return BurndownResponse.builder()
                .sprintName(sprint.getName())
                .totalPoints(totalPoints)
                .points(points)
                .build();
    }

    /**
     * Velocity across all sprints of a project: committed vs completed story points per sprint.
     * Committed is the points snapshot taken at sprint start; completed sprints read the END snapshot
     * because their unfinished issues have left the sprint. Sprints without snapshots fall back to live issues.
     */
    @Transactional(readOnly = true)
    public List<VelocityPointDto> getVelocity(UUID projectId) {
        List<Sprint> sprints = sprintRepository.findByProjectId(projectId);
        sprints.sort(Comparator.comparing(s -> s.getStartDate() != null ? s.getStartDate() : LocalDateTime.MIN));

        List<VelocityPointDto> result = new ArrayList<>();
        for (Sprint sprint : sprints) {
            List<Issue> issues = issueRepository.findBySprintId(sprint.getId());
            int committed = sprint.getCommittedPoints() != null
                    ? sprint.getCommittedPoints()
                    : issues.stream().mapToInt(this::points).sum();
            List<SprintIssueSnapshot> end = SprintService.COMPLETED.equals(sprint.getStatus())
                    ? snapshotRepository.findBySprintIdAndPhase(sprint.getId(), SprintIssueSnapshot.END)
                    : List.of();
            int completed = !end.isEmpty()
                    ? end.stream().filter(x -> DONE.equals(x.getStatus())).mapToInt(SprintIssueSnapshot::getStoryPoints).sum()
                    : issues.stream().filter(i -> DONE.equals(i.getStatus())).mapToInt(this::points).sum();
            result.add(VelocityPointDto.builder()
                    .sprintName(sprint.getName())
                    .committedPoints(committed)
                    .completedPoints(completed)
                    .build());
        }
        return result;
    }

    /**
     * Sprint report: committed scope (snapshot at start) versus final/current scope.
     * Current scope is the live issue list, or the END snapshot once the sprint is completed
     * (unfinished issues have left the sprint by then).
     */
    @Transactional(readOnly = true)
    public SprintReportDto getSprintReport(UUID sprintId) {
        Sprint sprint = sprintRepository.findById(sprintId)
                .orElseThrow(() -> new NoSuchElementException("Sprint không tồn tại."));

        boolean completedSprint = SprintService.COMPLETED.equals(sprint.getStatus());
        boolean hasEnd = completedSprint && snapshotRepository.existsBySprintIdAndPhase(sprintId, SprintIssueSnapshot.END);
        boolean hasStart = !SprintService.PLANNING.equals(sprint.getStatus())
                && snapshotRepository.existsBySprintIdAndPhase(sprintId, SprintIssueSnapshot.START);
        boolean legacy = !SprintService.PLANNING.equals(sprint.getStatus()) && (!hasStart || (completedSprint && !hasEnd));

        List<SprintReportDto.SprintReportItem> current;
        if (hasEnd) {
            current = snapshotRepository.findBySprintIdAndPhase(sprintId, SprintIssueSnapshot.END).stream()
                    .map(this::toItem).toList();
        } else {
            current = issueRepository.findBySprintId(sprintId).stream().map(this::toItem).toList();
        }

        List<SprintReportDto.SprintReportItem> committed;
        if (!hasStart) {
            committed = current; // nothing started yet (or legacy sprint without a snapshot)
        } else {
            committed = snapshotRepository.findBySprintIdAndPhase(sprintId, SprintIssueSnapshot.START).stream()
                    .map(this::toItem).toList();
        }

        Set<UUID> committedIds = committed.stream().map(SprintReportDto.SprintReportItem::getIssueId).collect(Collectors.toSet());
        Set<UUID> currentIds = current.stream().map(SprintReportDto.SprintReportItem::getIssueId).collect(Collectors.toSet());
        List<SprintReportDto.SprintReportItem> added = current.stream().filter(i -> !committedIds.contains(i.getIssueId())).toList();
        List<SprintReportDto.SprintReportItem> removed = committed.stream().filter(i -> !currentIds.contains(i.getIssueId())).toList();
        List<SprintReportDto.SprintReportItem> completed = current.stream().filter(i -> DONE.equals(i.getStatus())).toList();
        List<SprintReportDto.SprintReportItem> incomplete = current.stream().filter(i -> !DONE.equals(i.getStatus())).toList();

        return SprintReportDto.builder()
                .sprintId(sprint.getId())
                .sprintName(sprint.getName())
                .goal(sprint.getGoal())
                .status(sprint.getStatus())
                .startDate(sprint.getStartDate())
                .endDate(sprint.getEndDate())
                .capacityPoints(sprint.getCapacityPoints())
                .legacyData(legacy)
                .committedPoints(sum(committed)).committedIssues(committed.size())
                .addedPoints(sum(added)).addedIssues(added.size())
                .removedPoints(sum(removed)).removedIssues(removed.size())
                .completedPoints(sum(completed)).completedIssues(completed.size())
                .incompletePoints(sum(incomplete)).incompleteIssues(incomplete.size())
                .committed(committed).added(added).removed(removed)
                .completed(completed).incomplete(incomplete)
                .build();
    }

    private static int sum(List<SprintReportDto.SprintReportItem> items) {
        return items.stream().mapToInt(SprintReportDto.SprintReportItem::getStoryPoints).sum();
    }

    private SprintReportDto.SprintReportItem toItem(Issue i) {
        return SprintReportDto.SprintReportItem.builder().issueId(i.getId()).issueKey(i.getIssueKey()).title(i.getTitle())
                .status(i.getStatus()).storyPoints(points(i)).build();
    }

    private SprintReportDto.SprintReportItem toItem(SprintIssueSnapshot s) {
        return SprintReportDto.SprintReportItem.builder().issueId(s.getIssueId()).issueKey(s.getIssueKey()).title(s.getTitle())
                .status(s.getStatus()).storyPoints(s.getStoryPoints()).build();
    }
}
