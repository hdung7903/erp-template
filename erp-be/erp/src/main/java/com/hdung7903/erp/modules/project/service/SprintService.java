package com.hdung7903.erp.modules.project.service;

import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.dto.CompleteSprintRequest;
import com.hdung7903.erp.modules.project.dto.CreateSprintRequest;
import com.hdung7903.erp.modules.project.dto.SprintDto;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.entity.Sprint;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.project.repository.SprintRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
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
        int moved = issueRepository.moveUnfinishedIssues(sprint.getId(), targetId);
        log.info("Sprint {} completed, {} unfinished issue(s) moved to {}", sprint.getName(), moved,
                targetId != null ? targetId : "backlog");

        sprint = findSprint(sprintId);
        sprint.setStatus(COMPLETED);
        sprint.setEndDate(LocalDateTime.now());
        return sprintReportService.mapSprint(sprintRepository.save(sprint));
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
