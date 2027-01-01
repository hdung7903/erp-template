package com.hdung7903.erp.modules.issue.service;

import com.hdung7903.erp.modules.issue.dto.*;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.entity.IssueComment;
import com.hdung7903.erp.modules.issue.entity.IssueCommentMention;
import com.hdung7903.erp.modules.issue.repository.IssueCommentRepository;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.issue.repository.IssueSpecifications;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.entity.Sprint;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.project.repository.SprintRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class IssueService {

    static final List<String> VALID_STATUSES = List.of("BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE");

    private final IssueRepository issueRepository;
    private final IssueCommentRepository issueCommentRepository;
    private final com.hdung7903.erp.modules.issue.repository.IssueCommentMentionRepository mentionRepository;
    private final com.hdung7903.erp.modules.project.repository.ProjectMemberRepository projectMemberRepository;
    private final ProjectRepository projectRepository;
    private final SprintRepository sprintRepository;
    private final UserRepository userRepository;
    private final com.hdung7903.erp.modules.notification.service.NotificationService notificationService;
    private final com.hdung7903.erp.modules.issue.repository.IssueStatusHistoryRepository statusHistoryRepository;
    private final com.hdung7903.erp.modules.epic.repository.EpicRepository epicRepository;

    @Transactional
    public IssueDto createIssue(CreateIssueRequest request, User reporter) {
        if (request.getTitle() == null || request.getTitle().trim().isEmpty()) {
            throw new IllegalArgumentException("Tiêu đề công việc không được để trống.");
        }
        if (request.getProjectId() == null) {
            throw new IllegalArgumentException("ID dự án không được để trống.");
        }

        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new NoSuchElementException("Dự án không tồn tại."));

        Sprint sprint = null;
        if (request.getSprintId() != null) {
            sprint = sprintRepository.findById(request.getSprintId())
                    .orElseThrow(() -> new NoSuchElementException("Sprint không tồn tại."));
            if (!sprint.getProject().getId().equals(project.getId())) {
                throw new IllegalArgumentException("Sprint không thuộc dự án của công việc này.");
            }
            if ("COMPLETED".equals(sprint.getStatus())) {
                throw new IllegalStateException("Không thể thêm công việc vào Sprint đã hoàn thành.");
            }
        } else if (!Boolean.TRUE.equals(request.getBacklog())) {
            // Tự động gán vào Sprint ACTIVE hiện tại nếu có (trừ khi yêu cầu tạo vào backlog)
            sprint = sprintRepository.findFirstByProjectIdAndStatus(project.getId(), "ACTIVE").orElse(null);
        }

        User assignee = null;
        if (request.getAssigneeId() != null) {
            assignee = userRepository.findById(request.getAssigneeId())
                    .orElseThrow(() -> new NoSuchElementException("Nhân sự được gán không tồn tại."));
        }

        Issue parent = null;
        if (request.getParentId() != null) {
            parent = issueRepository.findById(request.getParentId())
                    .orElseThrow(() -> new NoSuchElementException("Issue cha không tồn tại."));
            if (!parent.getProject().getId().equals(project.getId())) {
                throw new IllegalArgumentException("Sub-task phải cùng dự án với issue cha.");
            }
            if (parent.getParent() != null) {
                throw new IllegalArgumentException("Chỉ hỗ trợ một cấp sub-task.");
            }
        }

        com.hdung7903.erp.modules.epic.entity.Epic epic = request.getEpicId() != null
                ? resolveEpic(request.getEpicId(), project.getId()) : null;

        // Tự động sinh mã Issue Key
        int next = issueRepository.findMaxIssueNumber(project.getId()) + 1;
        String issueKey = project.getProjectKey().toUpperCase() + "-" + next;

        String priority = request.getPriority() != null ? request.getPriority().toUpperCase() : "MEDIUM";
        String issueType = request.getIssueType() != null ? request.getIssueType().toUpperCase() : "TASK";

        Issue issue = Issue.builder()
                .project(project)
                .sprint(sprint)
                .issueKey(issueKey)
                .title(request.getTitle().trim())
                .description(request.getDescription())
                .issueType(issueType)
                .priority(priority)
                .status("TODO") // Mặc định là TODO khi tạo
                .storyPoints(request.getStoryPoints())
                .dueDate(request.getDueDate())
                .estimatedHours(request.getEstimatedHours())
                .reporter(reporter)
                .assignee(assignee)
                .parent(parent)
                .epic(epic)
                .rankValue(issueRepository.findMaxRank(project.getId()) + 1000)
                .build();

        Issue savedIssue = issueRepository.save(issue);
        recordStatus(savedIssue, null, savedIssue.getStatus(), reporter);
        
        // Notify assignee if assigned
        if (assignee != null && !assignee.getId().equals(reporter.getId())) {
            notificationService.createNotification(
                    assignee,
                    "Phân công công việc mới",
                    String.format("Bạn đã được gán công việc '%s' (%s) trong dự án %s.", 
                            savedIssue.getTitle(), savedIssue.getIssueKey(), project.getName()),
                    "ISSUE",
                    savedIssue.getId()
            );
        }

        return mapToDto(savedIssue);
    }
    @Transactional(readOnly = true)
    public Map<String, Object> searchIssues(String q, UUID projectId, String status, String type,
                                            String priority, UUID assigneeId, java.util.Collection<UUID> visibleProjects,
                                            int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 50);
        org.springframework.data.jpa.domain.Specification<Issue> spec = org.springframework.data.jpa.domain.Specification.allOf(
                java.util.stream.Stream.of(IssueSpecifications.text(q), IssueSpecifications.project(projectId), IssueSpecifications.projectIn(visibleProjects),
                        IssueSpecifications.assignee(assigneeId), IssueSpecifications.field("status", status),
                        IssueSpecifications.field("issueType", type), IssueSpecifications.field("priority", priority))
                        .filter(java.util.Objects::nonNull).collect(Collectors.toList()));
        org.springframework.data.domain.Page<Issue> result = issueRepository.findAll(spec,
                // with a ranked full-text query the ordering comes from the specification (ts_rank, then newest)
                IssueSpecifications.isRanked(q)
                        ? org.springframework.data.domain.PageRequest.of(Math.max(page, 0), safeSize)
                        : org.springframework.data.domain.PageRequest.of(Math.max(page, 0), safeSize,
                        org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt")));
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("content", result.getContent().stream().map(this::mapToDto).collect(Collectors.toList()));
        body.put("page", result.getNumber());
        body.put("size", result.getSize());
        body.put("totalElements", result.getTotalElements());
        body.put("totalPages", result.getTotalPages());
        return body;
    }


    @Transactional(readOnly = true)
    public List<IssueDto> getIssuesByProject(UUID projectId, UUID sprintId, String status, String issueType) {
        List<Issue> issues;
        if (sprintId != null) {
            issues = issueRepository.findByProjectIdAndSprintId(projectId, sprintId);
        } else {
            issues = issueRepository.findByProjectId(projectId);
        }

        return issues.stream()
                .sorted(java.util.Comparator.comparing(Issue::getRankValue))
                .filter(i -> status == null || status.trim().isEmpty() || status.equalsIgnoreCase(i.getStatus()))
                .filter(i -> issueType == null || issueType.trim().isEmpty() || issueType.equalsIgnoreCase(i.getIssueType()))
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public UUID projectIdOf(UUID issueId) {
        return issueRepository.findById(issueId)
                .orElseThrow(() -> new NoSuchElementException("Công việc không tồn tại."))
                .getProject().getId();
    }

    @Transactional(readOnly = true)
    public List<IssueDto> getSubtasks(UUID parentId) {
        return issueRepository.findSubtasks(parentId).stream().map(this::mapToDto).collect(Collectors.toList());
    }

    /**
     * Places an issue directly before {@code beforeIssueId} in the project's backlog order,
     * or at the very end when that is null.
     */
    @Transactional
    public IssueDto rankIssue(UUID issueId, UUID beforeIssueId) {
        Issue issue = issueRepository.findById(issueId)
                .orElseThrow(() -> new NoSuchElementException("Công việc không tồn tại."));
        if (issueId.equals(beforeIssueId)) {
            return mapToDto(issue);
        }
        List<Issue> ordered = issueRepository.findByProjectOrdered(issue.getProject().getId()).stream()
                .filter(i -> !i.getId().equals(issueId)).collect(Collectors.toList());
        double rank;
        if (beforeIssueId == null) {
            rank = ordered.isEmpty() ? 1000 : ordered.get(ordered.size() - 1).getRankValue() + 1000;
        } else {
            int idx = -1;
            for (int i = 0; i < ordered.size(); i++) {
                if (ordered.get(i).getId().equals(beforeIssueId)) { idx = i; break; }
            }
            if (idx < 0) throw new IllegalArgumentException("Issue mốc không thuộc cùng dự án.");
            double next = ordered.get(idx).getRankValue();
            rank = idx == 0 ? next - 1000 : (ordered.get(idx - 1).getRankValue() + next) / 2;
        }
        issue.setRankValue(rank);
        issue.setUpdatedAt(LocalDateTime.now());
        return mapToDto(issueRepository.save(issue));
    }

    @Transactional(readOnly = true)
    public List<IssueDto> getIssuesByProjectKey(String key) {
        Project project = projectRepository.findByProjectKey(key.trim().toUpperCase())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy dự án với Key: " + key));
        return issueRepository.findByProjectId(project.getId()).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }


    private void recordStatus(Issue issue, String from, String to, User by) {
        statusHistoryRepository.save(com.hdung7903.erp.modules.issue.entity.IssueStatusHistory.builder()
                .issue(issue).fromStatus(from).toStatus(to).changedBy(by != null ? by.getId() : null).build());
    }
    @Transactional
    public IssueDto updateIssueStatus(UUID issueId, UpdateIssueStatusRequest request, User currentUser) {
        Issue issue = issueRepository.findById(issueId)
                .orElseThrow(() -> new NoSuchElementException("Công việc không tồn tại."));

        if (request.getStatus() == null || request.getStatus().trim().isEmpty()) {
            throw new IllegalArgumentException("Trạng thái chuyển đổi không hợp lệ.");
        }

        String oldStatus = issue.getStatus();
        String newStatus = request.getStatus().trim().toUpperCase();
        if (!VALID_STATUSES.contains(newStatus)) {
            throw new IllegalArgumentException("Trạng thái '" + newStatus + "' không hợp lệ. Cho phép: " + VALID_STATUSES);
        }
        issue.setStatus(newStatus);
        issue.setUpdatedAt(LocalDateTime.now());

        Issue savedIssue = issueRepository.save(issue);
        if (!newStatus.equals(oldStatus)) recordStatus(savedIssue, oldStatus, newStatus, currentUser);

        // Notify reporter and assignee
        if (issue.getAssignee() != null && !issue.getAssignee().getId().equals(currentUser.getId())) {
            notificationService.createNotification(
                    issue.getAssignee(),
                    "Cập nhật trạng thái công việc",
                    String.format("Công việc '%s' (%s) đã được chuyển từ %s sang %s.", 
                            issue.getTitle(), issue.getIssueKey(), oldStatus, newStatus),
                    "ISSUE",
                    issue.getId()
            );
        }
        if (!issue.getReporter().getId().equals(currentUser.getId()) && 
            (issue.getAssignee() == null || !issue.getReporter().getId().equals(issue.getAssignee().getId()))) {
            notificationService.createNotification(
                    issue.getReporter(),
                    "Cập nhật trạng thái công việc",
                    String.format("Công việc '%s' (%s) đã được chuyển từ %s sang %s.", 
                            issue.getTitle(), issue.getIssueKey(), oldStatus, newStatus),
                    "ISSUE",
                    issue.getId()
            );
        }

        return mapToDto(savedIssue);
    }

    @Transactional
    public IssueCommentDto addComment(UUID issueId, String content, User author) {
        if (content == null || content.trim().isEmpty()) {
            throw new IllegalArgumentException("Nội dung thảo luận không được để trống.");
        }

        Issue issue = issueRepository.findById(issueId)
                .orElseThrow(() -> new NoSuchElementException("Công việc không tồn tại."));

        IssueComment comment = IssueComment.builder()
                .issue(issue)
                .author(author)
                .content(content.trim())
                .build();

        IssueComment savedComment = issueCommentRepository.save(comment);

        // Only members of the issue's project can be mentioned; unknown handles are silently ignored.
        List<User> mentioned = resolveMentions(savedComment.getContent(), issue.getProject().getId());
        for (User u : mentioned) {
            mentionRepository.save(IssueCommentMention.builder().comment(savedComment).user(u).build());
            if (!u.getId().equals(author.getId())) {
                notificationService.createNotification(u, "Bạn được nhắc đến",
                        String.format("%s đã nhắc đến bạn trong %s: %s", author.getFullName(), issue.getIssueKey(),
                                abbreviate(savedComment.getContent())),
                        "ISSUE", issue.getId());
            }
        }

        return toCommentDto(savedComment, mentioned.stream().map(this::toMentionDto).collect(Collectors.toList()));
    }

    private List<User> resolveMentions(String content, UUID projectId) {
        Set<String> handles = MentionParser.extractHandles(content);
        if (handles.isEmpty()) return List.of();
        return projectMemberRepository.findByProjectId(projectId).stream()
                .map(com.hdung7903.erp.modules.project.entity.ProjectMember::getUser)
                .filter(u -> handles.contains(MentionParser.handleOf(u.getEmail())))
                .collect(Collectors.toList());
    }

    private static String abbreviate(String text) {
        return text.length() <= 100 ? text : text.substring(0, 100) + "...";
    }

    private IssueMentionDto toMentionDto(User u) {
        return IssueMentionDto.builder().userId(u.getId())
                .handle(MentionParser.handleOf(u.getEmail())).fullName(u.getFullName()).build();
    }

    private IssueCommentDto toCommentDto(IssueComment c, List<IssueMentionDto> mentions) {
        return IssueCommentDto.builder()
                .id(c.getId())
                .senderName(c.getAuthor().getFullName())
                .senderEmail(c.getAuthor().getEmail())
                .senderAvatar(c.getAuthor().getAvatarUrl())
                .content(c.getContent())
                .createdAt(c.getCreatedAt())
                .mentions(mentions)
                .build();
    }

    @Transactional
    public IssueDto updateIssue(UUID issueId, UpdateIssueRequest request, User currentUser) {
        Issue issue = issueRepository.findById(issueId)
                .orElseThrow(() -> new NoSuchElementException("Công việc không tồn tại."));
        UUID projectId = issue.getProject().getId();
        User previousAssignee = issue.getAssignee();

        if (request.getTitle() != null) {
            if (request.getTitle().isBlank()) {
                throw new IllegalArgumentException("Tiêu đề công việc không được để trống.");
            }
            issue.setTitle(request.getTitle().trim());
        }
        if (request.getDescription() != null) issue.setDescription(request.getDescription());
        if (request.getIssueType() != null) issue.setIssueType(request.getIssueType().toUpperCase());
        if (request.getPriority() != null) issue.setPriority(request.getPriority().toUpperCase());
        if (request.getStoryPoints() != null) issue.setStoryPoints(request.getStoryPoints());
        if (request.getDueDate() != null) issue.setDueDate(request.getDueDate());
        if (request.getEstimatedHours() != null) issue.setEstimatedHours(request.getEstimatedHours());

        if (Boolean.TRUE.equals(request.getClearAssignee())) {
            issue.setAssignee(null);
        } else if (request.getAssigneeId() != null) {
            issue.setAssignee(userRepository.findById(request.getAssigneeId())
                    .orElseThrow(() -> new NoSuchElementException("Nhân sự được gán không tồn tại.")));
        }

        if (Boolean.TRUE.equals(request.getClearSprint())) {
            issue.setSprint(null);
        } else if (request.getSprintId() != null) {
            Sprint sprint = sprintRepository.findById(request.getSprintId())
                    .orElseThrow(() -> new NoSuchElementException("Sprint không tồn tại."));
            if (!sprint.getProject().getId().equals(projectId)) {
                throw new IllegalArgumentException("Sprint không thuộc dự án của công việc này.");
            }
            if ("COMPLETED".equals(sprint.getStatus())) {
                throw new IllegalStateException("Không thể thêm công việc vào Sprint đã hoàn thành.");
            }
            issue.setSprint(sprint);
        }

        if (Boolean.TRUE.equals(request.getClearEpic())) {
            issue.setEpic(null);
        } else if (request.getEpicId() != null) {
            issue.setEpic(resolveEpic(request.getEpicId(), projectId));
        }

        issue.setUpdatedAt(LocalDateTime.now());
        Issue saved = issueRepository.save(issue);

        User newAssignee = saved.getAssignee();
        boolean assigneeChanged = newAssignee != null
                && (previousAssignee == null || !previousAssignee.getId().equals(newAssignee.getId()));
        if (assigneeChanged && !newAssignee.getId().equals(currentUser.getId())) {
            notificationService.createNotification(
                    newAssignee,
                    "Phân công công việc mới",
                    String.format("Bạn đã được gán công việc '%s' (%s).", saved.getTitle(), saved.getIssueKey()),
                    "ISSUE",
                    saved.getId()
            );
        }
        return mapToDto(saved);
    }

    /** Soft-deletes an issue. Allowed for the reporter or users who can edit the project. */
    @Transactional
    public void deleteIssue(UUID issueId, User currentUser, boolean canEditProject) {
        Issue issue = issueRepository.findById(issueId)
                .orElseThrow(() -> new NoSuchElementException("Công việc không tồn tại."));
        boolean isReporter = issue.getReporter() != null && issue.getReporter().getId().equals(currentUser.getId());
        if (!isReporter && !canEditProject) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Chỉ người tạo hoặc quản lý dự án mới được xóa công việc này.");
        }
        issueRepository.delete(issue);
    }

    @Transactional(readOnly = true)
    public IssueDto getIssueDetail(UUID id) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Công việc không tồn tại."));
        
        List<IssueComment> comments = issueCommentRepository.findByIssueIdOrderByCreatedAtAsc(id);
        IssueDto dto = mapToDto(issue);
        dto.setSubtaskCount((int) issueRepository.countByParentId(id));
        
        Map<UUID, List<IssueMentionDto>> mentionsByComment = comments.isEmpty() ? Map.of()
                : mentionRepository.findByCommentIdIn(comments.stream().map(IssueComment::getId).toList()).stream()
                        .collect(Collectors.groupingBy(m -> m.getComment().getId(),
                                Collectors.mapping(m -> toMentionDto(m.getUser()), Collectors.toList())));
        dto.setComments(comments.stream()
                .map(c -> toCommentDto(c, mentionsByComment.getOrDefault(c.getId(), List.of())))
                .collect(Collectors.toList()));

        return dto;
    }

    private com.hdung7903.erp.modules.epic.entity.Epic resolveEpic(UUID epicId, UUID projectId) {
        com.hdung7903.erp.modules.epic.entity.Epic epic = epicRepository.findById(epicId)
                .orElseThrow(() -> new NoSuchElementException("Epic không tồn tại."));
        if (!epic.getProject().getId().equals(projectId)) {
            throw new IllegalArgumentException("Epic không thuộc dự án của công việc này.");
        }
        return epic;
    }

    private IssueDto mapToDto(Issue issue) {
        return IssueDto.builder()
                .id(issue.getId())
                .projectId(issue.getProject().getId())
                .projectKey(issue.getProject().getProjectKey())
                .sprintId(issue.getSprint() != null ? issue.getSprint().getId() : null)
                .sprintName(issue.getSprint() != null ? issue.getSprint().getName() : "Backlog")
                .issueKey(issue.getIssueKey())
                .title(issue.getTitle())
                .description(issue.getDescription())
                .issueType(issue.getIssueType())
                .priority(issue.getPriority())
                .status(issue.getStatus())
                .storyPoints(issue.getStoryPoints())
                .dueDate(issue.getDueDate())
                .estimatedHours(issue.getEstimatedHours())
                .actualHours(issue.getActualHours())
                .reporterName(issue.getReporter().getFullName())
                .reporterEmail(issue.getReporter().getEmail())
                .assigneeId(issue.getAssignee() != null ? issue.getAssignee().getId() : null)
                .assigneeName(issue.getAssignee() != null ? issue.getAssignee().getFullName() : "Chưa phân công")
                .assigneeEmail(issue.getAssignee() != null ? issue.getAssignee().getEmail() : null)
                .assigneeAvatar(issue.getAssignee() != null ? issue.getAssignee().getAvatarUrl() : null)
                .rankValue(issue.getRankValue())
                .parentId(issue.getParent() != null ? issue.getParent().getId() : null)
                .parentKey(issue.getParent() != null ? issue.getParent().getIssueKey() : null)
                .epicId(issue.getEpic() != null ? issue.getEpic().getId() : null)
                .epicKey(issue.getEpic() != null ? issue.getEpic().getEpicKey() : null)
                .epicName(issue.getEpic() != null ? issue.getEpic().getName() : null)
                .epicColour(issue.getEpic() != null ? issue.getEpic().getColour() : null)
                .createdAt(issue.getCreatedAt())
                .updatedAt(issue.getUpdatedAt())
                .comments(Collections.emptyList())
                .build();
    }
}
