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
}
