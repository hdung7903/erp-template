package com.hdung7903.erp.modules.epic.service;

import com.hdung7903.erp.modules.epic.dto.CreateEpicRequest;
import com.hdung7903.erp.modules.epic.dto.EpicDto;
import com.hdung7903.erp.modules.epic.dto.UpdateEpicRequest;
import com.hdung7903.erp.modules.epic.entity.Epic;
import com.hdung7903.erp.modules.epic.repository.EpicRepository;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.notification.service.NotificationService;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.shared.audit.AuditLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class EpicService {

    static final String DEFAULT_COLOUR = "#7C3AED";

    private final EpicRepository epicRepository;
    private final ProjectRepository projectRepository;
    private final IssueRepository issueRepository;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    @Transactional(readOnly = true)
    public List<EpicDto> list(UUID projectId) {
        Map<UUID, long[]> progress = progressOf(projectId);
        return epicRepository.findByProject(projectId).stream()
                .map(e -> toDto(e, progress.get(e.getId()))).toList();
    }

    @Transactional(readOnly = true)
    public EpicDto get(UUID epicId) {
        Epic epic = find(epicId);
        return toDto(epic, progressOf(epic.getProject().getId()).get(epicId));
    }

    @Transactional
    public EpicDto create(UUID projectId, CreateEpicRequest req, User actor) {
        Project project = projectRepository.findByIdForUpdate(projectId)
                .orElseThrow(() -> new NoSuchElementException("Dự án không tồn tại."));
        String name = req.getName() == null ? "" : req.getName().trim();
        if (name.isEmpty()) throw new IllegalArgumentException("Tên epic không được để trống.");
        String key = project.getProjectKey().toUpperCase() + "-E" + (epicRepository.findMaxEpicNumber(projectId) + 1);
        Epic saved = epicRepository.save(Epic.builder().project(project).epicKey(key).name(name)
                .description(req.getDescription())
                .colour(req.getColour() != null ? req.getColour().toUpperCase() : DEFAULT_COLOUR).build());
        return toDto(saved, null);
    }

    @Transactional
    public EpicDto update(UUID epicId, UpdateEpicRequest req, User actor) {
        Epic epic = find(epicId);
        if (req.getName() != null) {
            if (req.getName().isBlank()) throw new IllegalArgumentException("Tên epic không được để trống.");
            epic.setName(req.getName().trim());
        }
        if (req.getDescription() != null) epic.setDescription(req.getDescription());
        if (req.getColour() != null) epic.setColour(req.getColour().toUpperCase());
        if (req.getStatus() != null) epic.setStatus(req.getStatus().toUpperCase());
        epic.setUpdatedAt(LocalDateTime.now());
        Epic saved = epicRepository.save(epic);
        return toDto(saved, progressOf(saved.getProject().getId()).get(epicId));
    }

    /** Soft-deletes the epic; its issues stay in the project and simply lose the epic link. */
    @Transactional
    public void delete(UUID epicId, User actor) {
        Epic epic = find(epicId);
        int detached = epicRepository.detachIssues(epicId);
        epicRepository.delete(epic);
        if (detached > 0) {
            auditLogService.saveLog(actor != null ? actor.getId() : null, actor != null ? actor.getEmail() : "SYSTEM",
                    "UPDATE", "Epic", epic.getId(),
                    "Xoá epic " + epic.getEpicKey() + ", gỡ liên kết epic khỏi " + detached + " issue.");
        }
    }

    @Transactional
    public EpicDto assignIssues(UUID epicId, List<UUID> issueIds, User actor) {
        Epic epic = find(epicId);
        UUID projectId = epic.getProject().getId();
        if (issueIds == null || issueIds.isEmpty()) throw new IllegalArgumentException("Chưa chọn issue nào.");
        for (UUID id : new LinkedHashSet<>(issueIds)) {
            Issue issue = issueRepository.findById(id)
                    .orElseThrow(() -> new NoSuchElementException("Issue không tồn tại."));
            if (!issue.getProject().getId().equals(projectId)) {
                throw new IllegalArgumentException("Issue " + issue.getId() + " không thuộc dự án của epic.");
            }
            if (issue.getEpic() != null && issue.getEpic().getId().equals(epicId)) continue;
            issue.setEpic(epic);
            issue.setUpdatedAt(LocalDateTime.now());
            issueRepository.save(issue);
            audit(actor, "UPDATE", issue, "Gán " + issue.getIssueKey() + " vào epic " + epic.getEpicKey() + ".");
            User assignee = issue.getAssignee();
            if (assignee != null && actor != null && !assignee.getId().equals(actor.getId())) {
                notificationService.createNotification(assignee, "Công việc được gán vào Epic",
                        String.format("Công việc '%s' (%s) đã được gán vào epic %s.",
                                issue.getTitle(), issue.getIssueKey(), epic.getName()), "ISSUE", issue.getId());
            }
        }
        return toDto(epic, progressOf(projectId).get(epicId));
    }

    @Transactional
    public EpicDto unassignIssue(UUID epicId, UUID issueId, User actor) {
        Epic epic = find(epicId);
        Issue issue = issueRepository.findById(issueId)
                .orElseThrow(() -> new NoSuchElementException("Issue không tồn tại."));
        if (!issue.getProject().getId().equals(epic.getProject().getId())) {
            throw new IllegalArgumentException("Issue " + issue.getId() + " không thuộc dự án của epic.");
        }
        if (issue.getEpic() != null && issue.getEpic().getId().equals(epicId)) {
            issue.setEpic(null);
            issue.setUpdatedAt(LocalDateTime.now());
            issueRepository.save(issue);
            audit(actor, "UPDATE", issue, "Gỡ " + issue.getIssueKey() + " khỏi epic " + epic.getEpicKey() + ".");
        }
        return toDto(epic, progressOf(epic.getProject().getId()).get(epicId));
    }

    @Transactional(readOnly = true)
    public UUID projectIdOf(UUID epicId) {
        return find(epicId).getProject().getId();
    }

    private Epic find(UUID id) {
        return epicRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Epic không tồn tại."));
    }

    /** Epic CRUD is audited by AuditListener; assignment changes get an explicit, descriptive entry. */
    private void audit(User actor, String action, Issue issue, String details) {
        auditLogService.saveLog(actor != null ? actor.getId() : null, actor != null ? actor.getEmail() : "SYSTEM",
                action, "Issue", issue.getId(), details);
    }

    /** epicId to [issues, doneIssues, points, donePoints]. */
    private Map<UUID, long[]> progressOf(UUID projectId) {
        Map<UUID, long[]> map = new HashMap<>();
        for (Object[] row : epicRepository.progressByProject(projectId)) {
            map.put((UUID) row[0], new long[]{((Number) row[1]).longValue(), ((Number) row[2]).longValue(),
                    ((Number) row[3]).longValue(), ((Number) row[4]).longValue()});
        }
        return map;
    }

    private EpicDto toDto(Epic e, long[] p) {
        long[] v = p != null ? p : new long[4];
        return EpicDto.builder().id(e.getId()).projectId(e.getProject().getId())
                .projectKey(e.getProject().getProjectKey()).epicKey(e.getEpicKey()).name(e.getName())
                .description(e.getDescription()).colour(e.getColour()).status(e.getStatus())
                .issueCount((int) v[0]).doneIssueCount((int) v[1])
                .storyPoints((int) v[2]).doneStoryPoints((int) v[3]).createdAt(e.getCreatedAt()).build();
    }
}
