package com.hdung7903.erp.modules.project.service;

import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.dto.CompleteSprintRequest;
import com.hdung7903.erp.modules.project.dto.CreateSprintRequest;
import com.hdung7903.erp.modules.project.dto.SprintDto;
import com.hdung7903.erp.modules.project.dto.UpdateSprintRequest;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.project.entity.SprintIssueSnapshot;
import com.hdung7903.erp.modules.project.repository.SprintIssueSnapshotRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.entity.Sprint;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.project.repository.SprintRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.shared.audit.AuditLogService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

/** Sprint lifecycle: PLANNING -> ACTIVE -> COMPLETED (one ACTIVE sprint per project). */
@Service
@RequiredArgsConstructor
@Slf4j
public class SprintService {

    public static final String PLANNING = "PLANNING";
    public static final String ACTIVE = "ACTIVE";
    public static final String COMPLETED = "COMPLETED";

    private final SprintRepository sprintRepository;
    private final ProjectRepository projectRepository;
    private final IssueRepository issueRepository;
    private final SprintReportService sprintReportService;
    private final AuditLogService auditLogService;
    private final SprintIssueSnapshotRepository snapshotRepository;

    @Transactional
    public SprintDto createSprint(UUID projectId, CreateSprintRequest request) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new NoSuchElementException("Dự án không tồn tại."));
        validateDates(request.getStartDate(), request.getEndDate());

        Sprint sprint = sprintRepository.save(Sprint.builder()
                .project(project)
                .name(request.getName().trim())
                .goal(request.getGoal())
                .startDate(request.getStartDate() != null ? request.getStartDate().atStartOfDay() : null)
                .endDate(request.getEndDate() != null ? request.getEndDate().atTime(LocalTime.of(23, 59)) : null)
                .capacityPoints(request.getCapacityPoints())
                .status(PLANNING)
                .build());
        return sprintReportService.mapSprint(sprint);
    }

    @Transactional
    public SprintDto startSprint(UUID sprintId) {
        Sprint sprint = findSprint(sprintId);
        if (!PLANNING.equals(sprint.getStatus())) {
            throw new IllegalStateException("Chỉ có thể bắt đầu Sprint đang ở trạng thái PLANNING.");
        }
        sprintRepository.findFirstByProjectIdAndStatus(sprint.getProject().getId(), ACTIVE).ifPresent(active -> {
            throw new IllegalStateException("Dự án đang có Sprint '" + active.getName()
                    + "' hoạt động. Hãy hoàn thành Sprint đó trước.");
        });
        LocalDateTime now = LocalDateTime.now();
        if (sprint.getStartDate() == null || sprint.getStartDate().isAfter(now)) {
            sprint.setStartDate(now);
        }
        if (sprint.getEndDate() == null) {
            sprint.setEndDate(now.plusWeeks(2));
        }
        sprint.setStatus(ACTIVE);
        List<Issue> scope = issueRepository.findBySprintId(sprint.getId());
        sprint.setCommittedPoints(scope.stream().mapToInt(SprintService::points).sum());
        saveSnapshot(sprint.getId(), SprintIssueSnapshot.START, scope);
        return sprintReportService.mapSprint(sprintRepository.save(sprint));
    }

    @Transactional
    public SprintDto completeSprint(UUID sprintId, CompleteSprintRequest request) {
        Sprint sprint = findSprint(sprintId);
        if (!ACTIVE.equals(sprint.getStatus())) {
            throw new IllegalStateException("Chỉ có thể hoàn thành Sprint đang ACTIVE.");
        }

        UUID targetId = request != null ? request.getMoveUnfinishedToSprintId() : null;
        if (targetId != null) {
            Sprint target = findSprint(targetId);
            if (!target.getProject().getId().equals(sprint.getProject().getId())) {
                throw new IllegalArgumentException("Sprint đích không thuộc cùng dự án.");
            }
            if (COMPLETED.equals(target.getStatus()) || target.getId().equals(sprint.getId())) {
                throw new IllegalArgumentException("Sprint đích không hợp lệ.");
            }
        }
        // Freeze final membership before unfinished issues leave the sprint (sprint report reads this).
        saveSnapshot(sprint.getId(), SprintIssueSnapshot.END, issueRepository.findBySprintId(sprint.getId()));
        int moved = issueRepository.moveUnfinishedIssues(sprint.getId(), targetId);
        log.info("Sprint {} completed, {} unfinished issue(s) moved to {}", sprint.getName(), moved,
                targetId != null ? targetId : "backlog");

        sprint = findSprint(sprintId);
        sprint.setStatus(COMPLETED);
        sprint.setEndDate(LocalDateTime.now());
        return sprintReportService.mapSprint(sprintRepository.save(sprint));
    }

    /** Edits name/goal/dates/capacity. Only PLANNING or ACTIVE sprints are editable. */
    @Transactional
    public SprintDto updateSprint(UUID sprintId, UpdateSprintRequest request) {
        Sprint sprint = findSprint(sprintId);
        if (COMPLETED.equals(sprint.getStatus())) {
            throw new IllegalStateException("Không thể chỉnh sửa Sprint đã hoàn thành.");
        }
        validateDates(request.getStartDate(), request.getEndDate());
        boolean active = ACTIVE.equals(sprint.getStatus());
        if (active && (request.getStartDate() == null || request.getEndDate() == null)) {
            // Burndown and the sprint report need both dates once the sprint is running.
            throw new IllegalArgumentException("Sprint đang chạy phải có ngày bắt đầu và ngày kết thúc.");
        }
        sprint.setName(request.getName().trim());
        sprint.setGoal(request.getGoal());
        LocalDateTime currentStart = sprint.getStartDate();
        // Same start day on a running sprint: keep the real start moment recorded by startSprint.
        boolean keepStart = active && currentStart != null && currentStart.toLocalDate().equals(request.getStartDate());
        if (!keepStart) {
            sprint.setStartDate(request.getStartDate() != null ? request.getStartDate().atStartOfDay() : null);
        }
        sprint.setEndDate(request.getEndDate() != null ? request.getEndDate().atTime(LocalTime.of(23, 59)) : null);
        sprint.setCapacityPoints(request.getCapacityPoints());
        return sprintReportService.mapSprint(sprintRepository.save(sprint));
    }

    /** Deletes a PLANNING sprint; its issues go back to the backlog (rank untouched). */
    @Transactional
    public void deleteSprint(UUID sprintId, User actor) {
        Sprint sprint = findSprint(sprintId);
        if (!PLANNING.equals(sprint.getStatus())) {
            throw new IllegalStateException("Chỉ có thể xoá Sprint đang ở trạng thái PLANNING.");
        }
        // Jira puts the issues of a deleted sprint at the top of the backlog, keeping their sprint order.
        List<Issue> issues = issueRepository.findBySprintId(sprint.getId()).stream()
                .sorted(java.util.Comparator.comparing(Issue::getRankValue)).toList();
        double top = issueRepository.findMinRank(sprint.getProject().getId());
        for (int i = 0; i < issues.size(); i++) {
            Issue issue = issues.get(i);
            issue.setSprint(null);
            issue.setRankValue(top - (issues.size() - i) * 1000d);
        }
        issueRepository.saveAll(issues);
        log.info("Sprint {} deleted, {} issue(s) returned to the top of the backlog", sprint.getName(), issues.size());
        sprintRepository.delete(sprint);
        auditLogService.saveLog(actor != null ? actor.getId() : null, actor != null ? actor.getEmail() : "SYSTEM",
                "DELETE", "Sprint", sprint.getId(),
                "Xoá sprint " + sprint.getName() + ", đưa " + issues.size() + " issue lên đầu backlog.");
    }

    private void saveSnapshot(UUID sprintId, String phase, List<Issue> issues) {
        snapshotRepository.saveAll(issues.stream().map(i -> SprintIssueSnapshot.builder()
                .sprintId(sprintId)
                .issueId(i.getId())
                .phase(phase)
                .issueKey(i.getIssueKey())
                .title(i.getTitle())
                .status(i.getStatus())
                .storyPoints(points(i))
                .build()).toList());
    }

    private static int points(Issue i) {
        return i.getStoryPoints() != null ? i.getStoryPoints() : 0;
    }

    @Transactional(readOnly = true)
    public UUID projectIdOf(UUID sprintId) {
        return findSprint(sprintId).getProject().getId();
    }

    private Sprint findSprint(UUID id) {
        return sprintRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Sprint không tồn tại."));
    }

    private static void validateDates(LocalDate start, LocalDate end) {
        if (start != null && end != null && end.isBefore(start)) {
            throw new IllegalArgumentException("Ngày kết thúc Sprint phải sau ngày bắt đầu.");
        }
    }
}
