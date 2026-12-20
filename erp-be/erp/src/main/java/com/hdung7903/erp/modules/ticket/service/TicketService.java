package com.hdung7903.erp.modules.ticket.service;

import com.hdung7903.erp.modules.hrm.dto.OnboardEmployeeRequest;
import com.hdung7903.erp.modules.hrm.service.EmployeeService;
import com.hdung7903.erp.modules.ticket.dto.*;
import com.hdung7903.erp.modules.ticket.entity.Ticket;
import com.hdung7903.erp.modules.ticket.entity.TicketComment;
import com.hdung7903.erp.modules.ticket.entity.TicketTimeline;
import com.hdung7903.erp.modules.ticket.repository.TicketCommentRepository;
import com.hdung7903.erp.modules.ticket.repository.TicketRepository;
import com.hdung7903.erp.modules.ticket.repository.TicketTimelineRepository;
import com.hdung7903.erp.modules.user.entity.Department;
import com.hdung7903.erp.modules.user.entity.JobLevel;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.DepartmentRepository;
import com.hdung7903.erp.modules.user.repository.JobLevelRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TicketService {

    public static final String CLIENT_REQUEST = "CLIENT_REQUEST";
    /** Only files produced by the upload endpoint: /api/v1/tickets/files/<uuid>.<ext> */
    static final java.util.regex.Pattern FILE_URL = java.util.regex.Pattern.compile(
            "^/api/v1/tickets/files/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.[a-z0-9]{2,4}$");

    private final TicketRepository ticketRepository;
    private final TicketCommentRepository ticketCommentRepository;
    private final TicketTimelineRepository ticketTimelineRepository;
    private final com.hdung7903.erp.modules.issue.service.IssueService issueService;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final JobLevelRepository jobLevelRepository;
    private final EmployeeService employeeService;
    private final com.hdung7903.erp.modules.notification.service.NotificationService notificationService;

    @org.springframework.beans.factory.annotation.Value("${app.demo.lockdown:false}")
    private boolean demoLockdown;

    @Transactional
    public TicketDto createTicket(CreateTicketRequest request, User creator) {
        if (demoLockdown && "ACCOUNT_REQUEST".equals(request.getCategory())) {
            // Account tickets auto-provision (CREATE) or lock (LOCK) real accounts on approval
            throw new com.hdung7903.erp.shared.demo.DemoLockdown.LockedException();
        }
        if (request.getTitle() == null || request.getTitle().trim().isEmpty()) {
            throw new IllegalArgumentException("Tiêu đề yêu cầu không được để trống.");
        }
        if (request.getCategory() == null || request.getCategory().trim().isEmpty()) {
            throw new IllegalArgumentException("Danh mục yêu cầu không được để trống.");
        }

        if (request.getTargetSystemRole() != null && "ADMIN".equalsIgnoreCase(request.getTargetSystemRole().trim())) {
            throw new IllegalArgumentException("Không thể yêu cầu cấp vai trò ADMIN qua ticket.");
        }

        if (request.getFileUrl() != null && !request.getFileUrl().isBlank()
                && !FILE_URL.matcher(request.getFileUrl()).matches()) {
            throw new IllegalArgumentException("Đường dẫn tệp đính kèm không hợp lệ.");
        }

        User targetUser = null;
        if ("ACCOUNT_REQUEST".equals(request.getCategory()) && "LOCK".equals(request.getAccountAction())) {
            if (request.getTargetUserId() == null) {
                throw new IllegalArgumentException("Cần cung cấp ID nhân sự để thực hiện khóa tài khoản.");
            }
            targetUser = userRepository.findById(request.getTargetUserId())
                    .orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhân sự cần khóa với ID cung cấp."));
        }

        Ticket ticket = Ticket.builder()
                .title(request.getTitle().trim())
                .description(request.getDescription())
                .category(request.getCategory().toUpperCase())
                .priority(request.getPriority() != null ? request.getPriority().toUpperCase() : "MEDIUM")
                .status("NEW")
                .creator(creator)
                .accountAction(request.getAccountAction() != null ? request.getAccountAction().toUpperCase() : null)
                .targetFullName(request.getTargetFullName())
                .targetEmail(request.getTargetEmail())
                .targetRole(request.getTargetRole())
                .targetSystemRole(request.getTargetSystemRole() != null ? request.getTargetSystemRole().toUpperCase() : null)
                .targetLevel(request.getTargetLevel())
                .targetUser(targetUser)
                .fileUrl(request.getFileUrl())
                .fileName(request.getFileName())
                .clientId("CLIENT_REQUEST".equals(request.getCategory().toUpperCase()) ? request.getClientId() : null)
                .build();

        Ticket savedTicket = ticketRepository.save(ticket);

        // Save initial timeline
        TicketTimeline timeline = TicketTimeline.builder()
                .ticket(savedTicket)
                .title("Khởi tạo yêu cầu")
                .description("Yêu cầu hỗ trợ đã được tạo thành công trên hệ thống.")
                .status("NEW")
                .build();
        ticketTimelineRepository.save(timeline);

        return mapToDto(savedTicket);
    }

    @Transactional(readOnly = true)
    public Page<TicketDto> getTickets(String status, String category, User currentUser, Pageable pageable) {
        // Default deny: only holders of HRM_WRITE (HR/Admin) see everything; PMs also see the client desk
        Page<Ticket> ticketsPage;
        if (canViewAll(currentUser)) {
            if (status != null && !status.trim().isEmpty() && !"ALL".equalsIgnoreCase(status)) {
                ticketsPage = ticketRepository.findByStatus(status.trim().toUpperCase(), pageable);
            } else if (category != null && !category.trim().isEmpty() && !"ALL".equalsIgnoreCase(category)) {
                ticketsPage = ticketRepository.findByCategory(category.trim().toUpperCase(), pageable);
            } else {
                ticketsPage = ticketRepository.findAll(pageable);
            }
        } else if (isPm(currentUser)) {
            ticketsPage = ticketRepository.findByCreatorIdOrCategory(currentUser.getId(), CLIENT_REQUEST, pageable);
        } else {
            ticketsPage = ticketRepository.findByCreatorId(currentUser.getId(), pageable);
        }

        return ticketsPage.map(this::mapToDto);
    }

    @Transactional(readOnly = true)
    public TicketDto getTicketDetail(UUID id, User viewer) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Ticket không tồn tại."));
        assertCanView(ticket, viewer);
        
        List<TicketComment> comments = ticketCommentRepository.findByTicketIdOrderByCreatedAtAsc(id);
        List<TicketTimeline> timeline = ticketTimelineRepository.findByTicketIdOrderByCreatedAtAsc(id);

        TicketDto dto = mapToDtoWithDetails(ticket, comments, timeline);
        if (ticket.getIssueId() != null) {
            try {
                dto.setIssueKey(issueService.getIssueDetail(ticket.getIssueId()).getIssueKey());
            } catch (NoSuchElementException ignored) {
                // issue was deleted after conversion
            }
        }
        return dto;
    }

    private static boolean isPm(User u) {
        return u.getRole() != null && "PROJECT_MANAGER".equalsIgnoreCase(u.getRole().getName());
    }

    private static boolean canViewAll(User u) {
        return hasPermission(u, "HRM_WRITE");
    }

    /** Default deny: own tickets, the client desk for PMs, everything for HRM_WRITE/Admin. */
    private void assertCanView(Ticket ticket, User viewer) {
        boolean own = ticket.getCreator().getId().equals(viewer.getId());
        boolean pmOnClientDesk = isPm(viewer) && CLIENT_REQUEST.equals(ticket.getCategory());
        if (!own && !pmOnClientDesk && !canViewAll(viewer)) {
            throw new org.springframework.security.access.AccessDeniedException("Không có quyền xem ticket này.");
        }
    }

    private static boolean hasPermission(User user, String code) {
        if (user.getRole() == null) return false;
        if ("ADMIN".equalsIgnoreCase(user.getRole().getName())) return true;
        return user.getRole().getPermissions() != null && user.getRole().getPermissions().stream()
                .anyMatch(p -> code.equals(p.getCode()));
    }

    /** Turns a client request into a backlog issue in the given project and links the two. */
    @Transactional
    public TicketDto convertToIssue(UUID ticketId, UUID projectId, String issueType, User actor) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new NoSuchElementException("Ticket không tồn tại."));
        assertCanView(ticket, actor);
        String actorRole = actor.getRole() == null ? "" : actor.getRole().getName();
        if (!CLIENT_REQUEST.equals(ticket.getCategory())
                || !("PROJECT_MANAGER".equalsIgnoreCase(actorRole) || "ADMIN".equalsIgnoreCase(actorRole))) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Chỉ PM/Admin mới được chuyển yêu cầu của khách hàng thành issue.");
        }
        if (ticket.getIssueId() != null) {
            throw new IllegalStateException("Ticket này đã được chuyển thành issue.");
        }
        if (projectId == null) throw new IllegalArgumentException("Cần chọn dự án đích.");
        String priority = switch (ticket.getPriority()) {
            case "URGENT" -> "CRITICAL";
            case "LOW", "MEDIUM", "HIGH" -> ticket.getPriority();
            default -> "MEDIUM";
        };
        com.hdung7903.erp.modules.issue.dto.IssueDto issue = issueService.createIssue(
                com.hdung7903.erp.modules.issue.dto.CreateIssueRequest.builder()
                        .projectId(projectId)
                        .title(ticket.getTitle())
                        .description("Từ service desk (ticket " + ticket.getId() + ")\n\n"
                                + (ticket.getDescription() == null ? "" : ticket.getDescription()))
                        .issueType(issueType == null ? "TASK" : issueType)
                        .priority(priority)
                        .backlog(true)
                        .build(), actor);
        ticket.setIssueId(issue.getId());
        if ("NEW".equals(ticket.getStatus())) ticket.setStatus("IN_PROGRESS");
        ticket.setUpdatedAt(LocalDateTime.now());
        ticketRepository.save(ticket);
        ticketTimelineRepository.save(TicketTimeline.builder()
                .ticket(ticket).title("Đã chuyển thành issue")
                .description("Yêu cầu được chuyển thành " + issue.getIssueKey() + " trong dự án " + issue.getProjectKey() + ".")
                .status(ticket.getStatus()).build());
        TicketDto dto = mapToDto(ticket);
        dto.setIssueKey(issue.getIssueKey());
        return dto;
    }

    @Transactional
    public TicketDto updateTicketStatus(UUID ticketId, UpdateTicketStatusRequest request, User currentUser) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new NoSuchElementException("Ticket không tồn tại."));
        assertCanView(ticket, currentUser);
        boolean isAssignee = ticket.getAssignee() != null && ticket.getAssignee().getId().equals(currentUser.getId());
        boolean pmOnClientDesk = isPm(currentUser) && CLIENT_REQUEST.equals(ticket.getCategory());
        if (!canViewAll(currentUser) && !pmOnClientDesk && !isAssignee) {
            // The requester alone cannot move their own ticket through the workflow
            throw new org.springframework.security.access.AccessDeniedException("Không có quyền cập nhật trạng thái ticket này.");
        }
        if ("ACCOUNT_REQUEST".equals(ticket.getCategory()) && !hasPermission(currentUser, "HRM_WRITE")) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Chỉ HR/Admin mới được xử lý yêu cầu tài khoản.");
        }

        String oldStatus = ticket.getStatus();
        String newStatus = request.getStatus().trim().toUpperCase();

        if (request.getAssigneeId() != null) {
            User assignee = userRepository.findById(request.getAssigneeId())
                    .orElseThrow(() -> new NoSuchElementException("Không tìm thấy kỹ thuật viên được gán với ID cung cấp."));
            if (ticket.getAssignee() == null || !ticket.getAssignee().getId().equals(assignee.getId())) {
                ticket.setAssignee(assignee);
                // Notify assignee
                notificationService.createNotification(
                        assignee,
                        "Phân công yêu cầu hỗ trợ",
                        String.format("Bạn đã được gán xử lý yêu cầu hỗ trợ '%s'.", ticket.getTitle()),
                        "TICKET",
                        ticket.getId()
                );
            }
        }

        ticket.setStatus(newStatus);
        ticket.setUpdatedAt(LocalDateTime.now());

        // Notify ticket creator
        if (!ticket.getCreator().getId().equals(currentUser.getId())) {
            notificationService.createNotification(
                    ticket.getCreator(),
                    "Cập nhật yêu cầu hỗ trợ",
                    String.format("Yêu cầu '%s' của bạn đã được cập nhật trạng thái sang %s.", ticket.getTitle(), newStatus),
                    "TICKET",
                    ticket.getId()
            );
        }

        // Save timeline event
        String desc = String.format("Trạng thái chuyển đổi từ %s sang %s. Chú thích: %s",
                oldStatus, newStatus, request.getComment() != null ? request.getComment() : "Cập nhật định kỳ.");
        
        TicketTimeline timeline = TicketTimeline.builder()
                .ticket(ticket)
                .title("Cập nhật trạng thái")
                .description(desc)
                .status(newStatus)
                .build();
        ticketTimelineRepository.save(timeline);

        // INTEGRATION FLOW: Auto-Provisioning & Auto-Locking
        if ("ACCOUNT_REQUEST".equals(ticket.getCategory()) && 
            ("RESOLVED".equals(newStatus) || "CLOSED".equals(newStatus)) && 
            !List.of("RESOLVED", "CLOSED").contains(oldStatus)) {
            
            if ("CREATE".equals(ticket.getAccountAction())) {
                // AUTO-PROVISIONING: Create staff account automatically
                if (ticket.getTargetUser() == null) {
                    if (ticket.getTargetSystemRole() != null && "ADMIN".equalsIgnoreCase(ticket.getTargetSystemRole().trim())) {
                        throw new IllegalArgumentException("Không được tự động cấp vai trò ADMIN qua ticket.");
                    }
                    log.info("Auto-provisioning user from ticket approval: {}", ticket.getTargetEmail());
                    
                    // Fetch default department and jobLevel
                    Department department = departmentRepository.findAll().stream().findFirst()
                            .orElseThrow(() -> new NoSuchElementException("Không tìm thấy phòng ban mặc định nào để gán."));
                    
                    JobLevel level = jobLevelRepository.findAll().stream().findFirst().orElse(null);
                    
                    OnboardEmployeeRequest onboardRequest = OnboardEmployeeRequest.builder()
                            .fullName(ticket.getTargetFullName())
                            .email(ticket.getTargetEmail())
                            .phone("0987654321")
                            .identityNumber("123456789")
                            .departmentId(department.getId())
                            .levelId(level != null ? level.getId() : null)
                            .joinDate(LocalDate.now())
                            .skills(List.of("Java", "Spring Boot", "Git"))
                            .bankName("Vietcombank")
                            .bankAccount("1234567890")
                            .roleName(ticket.getTargetSystemRole() != null ? ticket.getTargetSystemRole() : "DEVELOPER")
                            .build();

                    try {
                        var employeeDto = employeeService.onboardEmployee(onboardRequest);
                        
                        // Set the created target user back to ticket
                        User createdUser = userRepository.findById(employeeDto.getId()).orElse(null);
                        ticket.setTargetUser(createdUser);
                        
                        // Log timeline log
                        TicketTimeline provisionTimeline = TicketTimeline.builder()
                                .ticket(ticket)
                                .title("Tự động tạo tài khoản")
                                .description("Tài khoản người dùng đã được tạo và kích hoạt tự động thành công. Mật khẩu tạm thời đã được gửi qua email.")
                                .status(newStatus)
                                .build();
                        ticketTimelineRepository.save(provisionTimeline);
                    } catch (Exception e) {
                        log.error("Failed to auto-provision user from ticket approval", e);
                        throw new IllegalArgumentException("Lỗi tự động kích hoạt tài khoản: " + e.getMessage());
                    }
                }
            } else if ("LOCK".equals(ticket.getAccountAction())) {
                // AUTO-LOCKING: Disable staff account automatically
                if (ticket.getTargetUser() != null) {
                    log.info("Auto-locking user from ticket approval: {}", ticket.getTargetUser().getEmail());
                    try {
                        employeeService.updateEmployeeStatus(ticket.getTargetUser().getId(), "INACTIVE");
                        
                        // Log timeline log
                        TicketTimeline lockTimeline = TicketTimeline.builder()
                                .ticket(ticket)
                                .title("Tự động khóa tài khoản")
                                .description("Tài khoản người dùng đã bị vô hiệu hóa (INACTIVE) tự động và tất cả phiên làm việc hiện tại đã bị chấm dứt.")
                                .status(newStatus)
                                .build();
                        ticketTimelineRepository.save(lockTimeline);
                    } catch (Exception e) {
                        log.error("Failed to auto-lock user from ticket approval", e);
                        throw new IllegalArgumentException("Lỗi tự động khóa tài khoản: " + e.getMessage());
                    }
                }
            }
        }

        Ticket savedTicket = ticketRepository.save(ticket);
        return mapToDto(savedTicket);
    }

    @Transactional
    public TicketCommentDto addComment(UUID ticketId, String content, User sender) {
        if (content == null || content.trim().isEmpty()) {
            throw new IllegalArgumentException("Nội dung bình luận không được để trống.");
        }

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new NoSuchElementException("Ticket không tồn tại."));
        assertCanView(ticket, sender);

        TicketComment comment = TicketComment.builder()
                .ticket(ticket)
                .sender(sender)
                .content(content.trim())
                .build();

        TicketComment savedComment = ticketCommentRepository.save(comment);

        return TicketCommentDto.builder()
                .id(savedComment.getId())
                .senderName(savedComment.getSender().getFullName())
                .senderEmail(savedComment.getSender().getEmail())
                .content(savedComment.getContent())
                .createdAt(savedComment.getCreatedAt())
                .build();
    }

    private TicketDto mapToDto(Ticket ticket) {
        return mapToDtoWithDetails(ticket, Collections.emptyList(), Collections.emptyList());
    }

    private TicketDto mapToDtoWithDetails(Ticket ticket, List<TicketComment> comments, List<TicketTimeline> timeline) {
        List<TicketCommentDto> commentDtos = comments.stream()
                .map(c -> TicketCommentDto.builder()
                        .id(c.getId())
                        .senderName(c.getSender().getFullName())
                        .senderEmail(c.getSender().getEmail())
                        .content(c.getContent())
                        .createdAt(c.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        List<TicketTimelineDto> timelineDtos = timeline.stream()
                .map(t -> TicketTimelineDto.builder()
                        .id(t.getId())
                        .title(t.getTitle())
                        .description(t.getDescription())
                        .status(t.getStatus())
                        .createdAt(t.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        return TicketDto.builder()
                .id(ticket.getId())
                .title(ticket.getTitle())
                .description(ticket.getDescription())
                .category(ticket.getCategory())
                .priority(ticket.getPriority())
                .status(ticket.getStatus())
                .creatorName(ticket.getCreator().getFullName())
                .creatorEmail(ticket.getCreator().getEmail())
                .assigneeName(ticket.getAssignee() != null ? ticket.getAssignee().getFullName() : null)
                .assigneeEmail(ticket.getAssignee() != null ? ticket.getAssignee().getEmail() : null)
                .createdAt(ticket.getCreatedAt())
                .updatedAt(ticket.getUpdatedAt())
                .accountAction(ticket.getAccountAction())
                .targetFullName(ticket.getTargetFullName())
                .targetEmail(ticket.getTargetEmail())
                .targetRole(ticket.getTargetRole())
                .targetSystemRole(ticket.getTargetSystemRole())
                .targetLevel(ticket.getTargetLevel())
                .targetUserId(ticket.getTargetUser() != null ? ticket.getTargetUser().getId() : null)
                .clientId(ticket.getClientId())
                .issueId(ticket.getIssueId())
                .fileUrl(ticket.getFileUrl())
                .fileName(ticket.getFileName())
                .comments(commentDtos)
                .timeline(timelineDtos)
                .build();
    }
}
