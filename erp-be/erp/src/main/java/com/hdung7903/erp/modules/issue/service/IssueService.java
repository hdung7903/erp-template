package com.hdung7903.erp.modules.issue.service;

import com.hdung7903.erp.modules.issue.dto.*;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.entity.IssueComment;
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
    private final ProjectRepository projectRepository;
    private final SprintRepository sprintRepository;
    private final UserRepository userRepository;
    private final com.hdung7903.erp.modules.notification.service.NotificationService notificationService;
    private final com.hdung7903.erp.modules.issue.repository.IssueStatusHistoryRepository statusHistoryRepository;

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
            parent = issueRepository.findById(request.getParentId()).orElse(null);
        }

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
                                            String priority, UUID assigneeId, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 50);
        org.springframework.data.jpa.domain.Specification<Issue> spec = org.springframework.data.jpa.domain.Specification.allOf(
                java.util.stream.Stream.of(IssueSpecifications.text(q), IssueSpecifications.project(projectId),
                        IssueSpecifications.assignee(assigneeId), IssueSpecifications.field("status", status),
                        IssueSpecifications.field("issueType", type), IssueSpecifications.field("priority", priority))
                        .filter(java.util.Objects::nonNull).collect(Collectors.toList()));
        org.springframework.data.domain.Page<Issue> result = issueRepository.findAll(spec,
                org.springframework.data.domain.PageRequest.of(Math.max(page, 0), safeSize,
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
                .filter(i -> status == null || status.trim().isEmpty() || status.equalsIgnoreCase(i.getStatus()))
                .filter(i -> issueType == null || issueType.trim().isEmpty() || issueType.equalsIgnoreCase(i.getIssueType()))
                .map(this::mapToDto)
                .collect(Collectors.toList());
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

        return IssueCommentDto.builder()
                .id(savedComment.getId())
                .senderName(savedComment.getAuthor().getFullName())
                .senderEmail(savedComment.getAuthor().getEmail())
                .senderAvatar("https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100")
                .content(savedComment.getContent())
                .createdAt(savedComment.getCreatedAt())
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
        
        dto.setComments(comments.stream().map(c -> IssueCommentDto.builder()
                .id(c.getId())
                .senderName(c.getAuthor().getFullName())
                .senderEmail(c.getAuthor().getEmail())
                .senderAvatar("https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100")
                .content(c.getContent())
                .createdAt(c.getCreatedAt())
                .build()).collect(Collectors.toList()));
                
        return dto;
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
                .assigneeAvatar(issue.getAssignee() != null ? "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100" : null)
                .parentId(issue.getParent() != null ? issue.getParent().getId() : null)
                .parentKey(issue.getParent() != null ? issue.getParent().getIssueKey() : null)
                .createdAt(issue.getCreatedAt())
                .updatedAt(issue.getUpdatedAt())
                .comments(Collections.emptyList())
                .build();
    }
}
