package com.hdung7903.erp.modules.resource;

import com.hdung7903.erp.modules.hrm.entity.LeaveRequest;
import com.hdung7903.erp.modules.hrm.repository.LeaveRequestRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.resource.dto.CreateAllocationRequest;
import com.hdung7903.erp.modules.resource.dto.UtilizationDto;
import com.hdung7903.erp.modules.resource.entity.Allocation;
import com.hdung7903.erp.modules.resource.repository.AllocationRepository;
import com.hdung7903.erp.modules.resource.service.ResourceService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ResourceServiceTest {

    @Mock AllocationRepository allocationRepository;
    @Mock UserRepository userRepository;
    @Mock ProjectRepository projectRepository;
    @Mock LeaveRequestRepository leaveRequestRepository;
    @Mock com.hdung7903.erp.modules.user.repository.UserSkillRepository skillRepository;
    @InjectMocks ResourceService service;

    User user;
    Project project;
    // 2030-01-07 is a Monday
    static final LocalDate MONDAY = LocalDate.of(2030, 1, 7);

    @BeforeEach
    void setUp() {
        user = User.builder().id(UUID.randomUUID()).fullName("Dev A").build();
        project = Project.builder().id(UUID.randomUUID()).projectKey("HDW").name("P").build();
    }

    @Test
    void overbookedWhenAllocationsExceedCapacity() {
        Allocation a1 = Allocation.builder().user(user).project(project).percent(70)
                .startDate(MONDAY).endDate(MONDAY.plusDays(13)).build();
        Allocation a2 = Allocation.builder().user(user).project(project).percent(50)
                .startDate(MONDAY).endDate(MONDAY.plusDays(6)).build();
        when(userRepository.findAll()).thenReturn(List.of(user));
        when(allocationRepository.findOverlapping(any(), any())).thenReturn(List.of(a1, a2));
        when(leaveRequestRepository.findApprovedOverlapping(any(), any())).thenReturn(List.of());

        UtilizationDto dto = service.utilization(MONDAY.plusDays(2), 2);

        assertEquals(MONDAY, dto.getWeeks().get(0));
        List<UtilizationDto.Cell> cells = dto.getRows().get(0).getCells();
        assertEquals(120, cells.get(0).getAllocatedPercent());
        assertTrue(cells.get(0).isOverbooked());
        assertEquals(70, cells.get(1).getAllocatedPercent());
        assertFalse(cells.get(1).isOverbooked());
    }

    @Test
    void leaveReducesCapacity() {
        Allocation a = Allocation.builder().user(user).project(project).percent(100)
                .startDate(MONDAY).endDate(MONDAY.plusDays(6)).build();
        LeaveRequest leave = LeaveRequest.builder().user(user).status("APPROVED")
                .startDate(MONDAY.plusDays(1).atStartOfDay()).endDate(MONDAY.plusDays(2).atStartOfDay())
                .totalDays(BigDecimal.valueOf(2)).reason("x").leaveType("ANNUAL").build();
        when(userRepository.findAll()).thenReturn(List.of(user));
        when(allocationRepository.findOverlapping(any(), any())).thenReturn(List.of(a));
        when(leaveRequestRepository.findApprovedOverlapping(any(), any())).thenReturn(List.of(leave));

        UtilizationDto.Cell cell = service.utilization(MONDAY, 1).getRows().get(0).getCells().get(0);

        assertEquals(60, cell.getCapacityPercent());
        assertTrue(cell.isOverbooked());
    }

    @Test
    void rejectsBadWeekCountAndDateRange() {
        assertThrows(IllegalArgumentException.class, () -> service.utilization(MONDAY, 0));
        assertThrows(IllegalArgumentException.class, () -> service.utilization(MONDAY, 27));
        CreateAllocationRequest req = new CreateAllocationRequest();
        req.setUserId(user.getId());
        req.setProjectId(project.getId());
        req.setPercent(50);
        req.setStartDate(MONDAY);
        req.setEndDate(MONDAY.minusDays(1));
        assertThrows(IllegalArgumentException.class, () -> service.create(req));
    }

    @Test
    void findPeopleMatchesSkillAndLevelAndSortsByFreeCapacity() {
        User busy = User.builder().id(UUID.randomUUID()).fullName("Busy").build();
        var javaExpert = com.hdung7903.erp.modules.user.entity.UserSkill.builder()
                .user(user).skillName("Java").proficiencyLevel("EXPERT").build();
        var javaBusy = com.hdung7903.erp.modules.user.entity.UserSkill.builder()
                .user(busy).skillName("Java 17").proficiencyLevel("ADVANCED").build();
        var reactOnly = com.hdung7903.erp.modules.user.entity.UserSkill.builder()
                .user(busy).skillName("React").proficiencyLevel("EXPERT").build();
        when(skillRepository.findAll()).thenReturn(List.of(javaExpert, javaBusy, reactOnly));
        when(userRepository.findAll()).thenReturn(List.of(user, busy));
        when(allocationRepository.findOverlapping(any(), any())).thenReturn(List.of(
                Allocation.builder().user(busy).project(project).percent(90)
                        .startDate(LocalDate.now().minusWeeks(1)).endDate(LocalDate.now().plusWeeks(8)).build()));
        when(leaveRequestRepository.findApprovedOverlapping(any(), any())).thenReturn(List.of());

        var people = service.findPeople("java", "ADVANCED", 2);

        assertEquals(2, people.size());
        assertEquals("Dev A", people.get(0).getUserName());   // fully free comes first
        assertEquals(100, people.get(0).getAvgFreePercent());
        assertEquals(10, people.get(1).getAvgFreePercent());
        assertEquals(1, service.findPeople("java", "EXPERT", 2).size());
        assertEquals(0, service.findPeople("cobol", null, 2).size());
        assertThrows(IllegalArgumentException.class, () -> service.findPeople(" ", null, 2));
        assertThrows(IllegalArgumentException.class, () -> service.findPeople("java", "GURU", 2));
    }
}
