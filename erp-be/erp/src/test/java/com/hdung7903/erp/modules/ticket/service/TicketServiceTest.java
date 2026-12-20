package com.hdung7903.erp.modules.ticket.service;

import com.hdung7903.erp.modules.hrm.dto.EmployeeDto;
import com.hdung7903.erp.modules.hrm.dto.OnboardEmployeeRequest;
import com.hdung7903.erp.modules.hrm.service.EmployeeService;
import com.hdung7903.erp.modules.ticket.dto.*;
import com.hdung7903.erp.modules.ticket.entity.Ticket;
import com.hdung7903.erp.modules.ticket.entity.TicketTimeline;
import com.hdung7903.erp.modules.ticket.repository.TicketCommentRepository;
import com.hdung7903.erp.modules.ticket.repository.TicketRepository;
import com.hdung7903.erp.modules.ticket.repository.TicketTimelineRepository;
import com.hdung7903.erp.modules.user.entity.Department;
import com.hdung7903.erp.modules.user.entity.JobLevel;
import com.hdung7903.erp.modules.user.entity.Role;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.DepartmentRepository;
import com.hdung7903.erp.modules.user.repository.JobLevelRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TicketServiceTest {

    @Mock
    private TicketRepository ticketRepository;

    @Mock
    private TicketCommentRepository ticketCommentRepository;

    @Mock
    private TicketTimelineRepository ticketTimelineRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private JobLevelRepository jobLevelRepository;

    @Mock
    private EmployeeService employeeService;

    @Mock
    private com.hdung7903.erp.modules.notification.service.NotificationService notificationService;

    @Mock
    private com.hdung7903.erp.modules.issue.service.IssueService issueService;

    @InjectMocks
    private TicketService ticketService;

    private User creator;
    private User admin;
    private Role hrRole;
    private Role adminRole;

    @BeforeEach
    void setUp() {
        hrRole = Role.builder().id(UUID.randomUUID()).name("HR_MANAGER").build();
        adminRole = Role.builder().id(UUID.randomUUID()).name("ADMIN").build();

        creator = User.builder()
                .id(UUID.randomUUID())
                .fullName("Trần Thị Bích")
                .email("hr@hdung7903.id.vn")
                .role(hrRole)
                .build();

        admin = User.builder()
                .id(UUID.randomUUID())
                .fullName("Nguyễn Văn Admin")
                .email("admin@hdung7903.id.vn")
                .role(adminRole)
                .build();
    }

    @Test
    void createTicket_Success() {
        CreateTicketRequest request = CreateTicketRequest.builder()
                .title("Cấp tài khoản mới cho Junior Dev")
                .category("ACCOUNT_REQUEST")
                .accountAction("CREATE")
                .targetFullName("Lê Văn Mới")
                .targetEmail("newdev@hdung7903.id.vn")
                .targetSystemRole("DEVELOPER")
                .build();

        Ticket savedTicket = Ticket.builder()
                .id(UUID.randomUUID())
                .title(request.getTitle())
                .category(request.getCategory())
                .accountAction(request.getAccountAction())
                .targetFullName(request.getTargetFullName())
                .targetEmail(request.getTargetEmail())
                .targetSystemRole(request.getTargetSystemRole())
                .creator(creator)
                .status("NEW")
                .build();

        when(ticketRepository.save(any(Ticket.class))).thenReturn(savedTicket);

        // Act
        TicketDto result = ticketService.createTicket(request, creator);

        // Assert
        assertNotNull(result);
        assertEquals("Cấp tài khoản mới cho Junior Dev", result.getTitle());
        assertEquals("ACCOUNT_REQUEST", result.getCategory());
        assertEquals("NEW", result.getStatus());
        assertEquals(creator.getFullName(), result.getCreatorName());

        verify(ticketRepository).save(any(Ticket.class));
        verify(ticketTimelineRepository).save(any(TicketTimeline.class));
    }

    @Test
    void updateTicketStatus_AutoProvisioning_OnResolved() {
        UUID ticketId = UUID.randomUUID();
        Ticket ticket = Ticket.builder()
                .id(ticketId)
                .title("Cấp tài khoản mới cho Junior Dev")
                .category("ACCOUNT_REQUEST")
                .accountAction("CREATE")
                .targetFullName("Lê Văn Mới")
                .targetEmail("newdev@hdung7903.id.vn")
                .targetSystemRole("DEVELOPER")
                .creator(creator)
                .status("NEW")
                .build();

        UpdateTicketStatusRequest updateRequest = UpdateTicketStatusRequest.builder()
                .status("RESOLVED")
                .comment("Đã hoàn tất onboarding")
                .build();

        when(ticketRepository.findById(ticketId)).thenReturn(Optional.of(ticket));
        when(ticketRepository.save(any(Ticket.class))).thenReturn(ticket);

        Department mockDept = Department.builder().id(UUID.randomUUID()).name("Development").build();
        JobLevel mockLevel = JobLevel.builder().id(UUID.randomUUID()).name("Junior").build();

        when(departmentRepository.findAll()).thenReturn(List.of(mockDept));
        when(jobLevelRepository.findAll()).thenReturn(List.of(mockLevel));

        EmployeeDto employeeDto = EmployeeDto.builder()
                .id(UUID.randomUUID())
                .fullName("Lê Văn Mới")
                .email("newdev@hdung7903.id.vn")
                .status("ACTIVE")
                .build();

        when(employeeService.onboardEmployee(any(OnboardEmployeeRequest.class))).thenReturn(employeeDto);
        when(userRepository.findById(any(UUID.class))).thenReturn(Optional.of(User.builder().id(employeeDto.getId()).build()));

        // Act
        TicketDto result = ticketService.updateTicketStatus(ticketId, updateRequest, admin);

        // Assert
        assertNotNull(result);
        assertEquals("RESOLVED", result.getStatus());
        verify(employeeService).onboardEmployee(any(OnboardEmployeeRequest.class));
        verify(ticketTimelineRepository, times(2)).save(any(TicketTimeline.class)); // 1 for status change, 1 for auto-onboarding log
    }

    @Test
    void updateTicketStatus_AutoLocking_OnResolved() {
        UUID ticketId = UUID.randomUUID();
        UUID targetUserId = UUID.randomUUID();
        User targetUser = User.builder()
                .id(targetUserId)
                .fullName("Lê Hoàng Hải")
                .email("hai.le@hdung7903.id.vn")
                .build();

        Ticket ticket = Ticket.builder()
                .id(ticketId)
                .title("Khóa tài khoản nhân viên thôi việc")
                .category("ACCOUNT_REQUEST")
                .accountAction("LOCK")
                .targetUser(targetUser)
                .creator(creator)
                .status("NEW")
                .build();

        UpdateTicketStatusRequest updateRequest = UpdateTicketStatusRequest.builder()
                .status("RESOLVED")
                .comment("Đã làm thủ tục thôi việc")
                .build();

        when(ticketRepository.findById(ticketId)).thenReturn(Optional.of(ticket));
        when(ticketRepository.save(any(Ticket.class))).thenReturn(ticket);

        EmployeeDto blockedEmployeeDto = EmployeeDto.builder()
                .id(targetUserId)
                .fullName("Lê Hoàng Hải")
                .status("INACTIVE")
                .build();

        when(employeeService.updateEmployeeStatus(targetUserId, "INACTIVE")).thenReturn(blockedEmployeeDto);

        // Act
        TicketDto result = ticketService.updateTicketStatus(ticketId, updateRequest, admin);

        // Assert
        assertNotNull(result);
        assertEquals("RESOLVED", result.getStatus());
        verify(employeeService).updateEmployeeStatus(targetUserId, "INACTIVE");
        verify(ticketTimelineRepository, times(2)).save(any(TicketTimeline.class)); // 1 for status change, 1 for auto-lock log
    }

    private User userWithRole(String roleName, String... perms) {
        Set<com.hdung7903.erp.modules.user.entity.Permission> ps = new HashSet<>();
        for (String c : perms) ps.add(com.hdung7903.erp.modules.user.entity.Permission.builder().code(c).build());
        Role r = Role.builder().id(UUID.randomUUID()).name(roleName).permissions(ps).build();
        return User.builder().id(UUID.randomUUID()).fullName(roleName).email(roleName + "@x.vn").role(r).build();
    }

    private Ticket ticketOf(String category, User owner) {
        UUID id = UUID.randomUUID();
        Ticket t = Ticket.builder().id(id).title("t").category(category).priority("MEDIUM")
                .accountAction("CREATE").targetFullName("X").targetEmail("x@x.vn")
                .targetSystemRole("ADMIN").creator(owner).status("NEW").build();
        lenient().when(ticketRepository.findById(id)).thenReturn(Optional.of(t));
        return t;
    }

    private UpdateTicketStatusRequest resolved() {
        return UpdateTicketStatusRequest.builder().status("RESOLVED").build();
    }

    @Test
    void updateStatus_accountRequest_deniedForDeveloperOwner() {
        User dev = userWithRole("DEVELOPER");
        Ticket t = ticketOf("ACCOUNT_REQUEST", dev);
        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> ticketService.updateTicketStatus(t.getId(), resolved(), dev));
        verifyNoInteractions(employeeService);
    }

    @Test
    void updateStatus_deniedWhenCannotView() {
        User dev = userWithRole("DEVELOPER");
        Ticket t = ticketOf("SUPPORT", creator);
        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> ticketService.updateTicketStatus(t.getId(), resolved(), dev));
    }

    @Test
    void updateStatus_autoProvisionRejectsAdminRole() {
        User hr = userWithRole("HR_MANAGER", "HRM_WRITE");
        Ticket t = ticketOf("ACCOUNT_REQUEST", creator);
        assertThrows(IllegalArgumentException.class,
                () -> ticketService.updateTicketStatus(t.getId(), resolved(), hr));
        verify(employeeService, never()).onboardEmployee(any());
    }

    @Test
    void createTicket_rejectsAdminTargetRole() {
        CreateTicketRequest req = CreateTicketRequest.builder().title("a").category("ACCOUNT_REQUEST")
                .accountAction("CREATE").targetSystemRole("admin").build();
        assertThrows(IllegalArgumentException.class, () -> ticketService.createTicket(req, creator));
    }

    @Test
    void addComment_deniedWhenCannotView() {
        User dev = userWithRole("DEVELOPER");
        Ticket t = ticketOf("SUPPORT", creator);
        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> ticketService.addComment(t.getId(), "hi", dev));
        verifyNoInteractions(ticketCommentRepository);
    }

    @Test
    void convertToIssue_deniedForDeveloperOnOthersTicket() {
        User dev = userWithRole("DEVELOPER", "ISSUE_CREATE");
        Ticket t = ticketOf("CLIENT_REQUEST", creator);
        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> ticketService.convertToIssue(t.getId(), UUID.randomUUID(), "TASK", dev));
        verifyNoInteractions(issueService);
    }

    @Test
    void convertToIssue_deniedForNonClientRequestEvenForPm() {
        User pm = userWithRole("PROJECT_MANAGER", "ISSUE_CREATE");
        Ticket t = ticketOf("SUPPORT", pm);
        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> ticketService.convertToIssue(t.getId(), UUID.randomUUID(), "TASK", pm));
        verifyNoInteractions(issueService);
    }

    @Test
    void convertToIssue_allowedForPmOnClientRequest() {
        User pm = userWithRole("PROJECT_MANAGER", "ISSUE_CREATE");
        Ticket t = ticketOf("CLIENT_REQUEST", creator);
        when(issueService.createIssue(any(), eq(pm))).thenReturn(
                com.hdung7903.erp.modules.issue.dto.IssueDto.builder().id(UUID.randomUUID()).issueKey("P-1").projectKey("P").build());
        TicketDto dto = ticketService.convertToIssue(t.getId(), UUID.randomUUID(), "TASK", pm);
        assertEquals("P-1", dto.getIssueKey());
    }

    @Test
    void getTickets_customRoleWithoutPermissionSeesOnlyOwn() {
        User custom = userWithRole("CUSTOM_ROLE");
        when(ticketRepository.findByCreatorId(eq(custom.getId()), any())).thenReturn(org.springframework.data.domain.Page.empty());
        ticketService.getTickets(null, null, custom, org.springframework.data.domain.Pageable.unpaged());
        verify(ticketRepository, never()).findAll(any(org.springframework.data.domain.Pageable.class));
    }

    @Test
    void getTicketDetail_deniedForCustomRoleOnOthersTicket() {
        User custom = userWithRole("CUSTOM_ROLE");
        Ticket t = ticketOf("SUPPORT", creator);
        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> ticketService.getTicketDetail(t.getId(), custom));
    }

    @Test
    void updateStatus_ownerCannotChangeOwnSupportTicket() {
        User owner = userWithRole("CUSTOM_ROLE");
        Ticket t = ticketOf("SUPPORT", owner);
        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> ticketService.updateTicketStatus(t.getId(), resolved(), owner));
    }

    @Test
    void createTicket_rejectsForeignFileUrl() {
        for (String url : List.of("http://evil.example/x.png", "/api/v1/tickets/files/../../etc/passwd",
                "/api/v1/tickets/files/abc.png")) {
            CreateTicketRequest req = CreateTicketRequest.builder().title("a").category("SUPPORT").fileUrl(url).build();
            assertThrows(IllegalArgumentException.class, () -> ticketService.createTicket(req, creator));
        }
    }

    @Test
    void createTicket_acceptsUploadedFileUrl() {
        when(ticketRepository.save(any(Ticket.class))).thenAnswer(inv -> inv.getArgument(0));
        CreateTicketRequest req = CreateTicketRequest.builder().title("a").category("SUPPORT")
                .fileUrl("/api/v1/tickets/files/" + UUID.randomUUID() + ".png").build();
        assertNotNull(ticketService.createTicket(req, creator));
    }
}
