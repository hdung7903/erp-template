package com.hdung7903.erp.modules.hrm.service;

import com.hdung7903.erp.modules.hrm.dto.*;
import com.hdung7903.erp.modules.hrm.entity.*;
import com.hdung7903.erp.modules.hrm.repository.*;
import com.hdung7903.erp.modules.notification.service.NotificationService;
import com.hdung7903.erp.modules.setting.service.SystemConfigService;
import com.hdung7903.erp.modules.user.entity.Role;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class LeaveServiceTest {

    @Mock LeaveRequestRepository leaveRequestRepository;
    @Mock LeaveBalanceRepository leaveBalanceRepository;
    @Mock LeaveRequestApprovalRepository approvalRepository;
    @Mock UserRepository userRepository;
    @Mock NotificationService notificationService;
    @Mock SystemConfigService systemConfigService;
    @InjectMocks LeaveService service;

    User user;
    User hr;
    User pm;

    // Monday 2026-06-01
    static final LocalDate MON = LocalDate.of(2026, 6, 1);

    @BeforeEach
    void setUp() {
        user = User.builder().id(UUID.randomUUID()).fullName("An").joinDate(LocalDate.of(2020, 1, 1)).build();
        hr = User.builder().id(UUID.randomUUID()).fullName("Hr").role(roleWith("HR_MANAGER", "LEAVE_APPROVE")).build();
        pm = User.builder().id(UUID.randomUUID()).fullName("Pm").role(roleWith("PROJECT_MANAGER", "LEAVE_APPROVE_PRELIMINARY")).build();
        for (User u : List.of(user, hr, pm)) when(userRepository.findById(u.getId())).thenReturn(Optional.of(u));
        when(systemConfigService.getWorkingHours()).thenReturn(new SystemConfigService.WorkingHoursConfig(
                LocalTime.of(8, 30), LocalTime.of(17, 30), LocalTime.of(12, 0), LocalTime.of(13, 0)));
        when(leaveBalanceRepository.save(any(LeaveBalance.class))).thenAnswer(i -> i.getArgument(0));
        when(leaveRequestRepository.sumOpenAnnualDays(any(), any(), any())).thenReturn(BigDecimal.ZERO);
        when(leaveRequestRepository.save(any(LeaveRequest.class))).thenAnswer(i -> i.getArgument(0));
    }

    private static Role roleWith(String name, String... codes) {
        java.util.Set<com.hdung7903.erp.modules.user.entity.Permission> perms = new java.util.HashSet<>();
        for (String c : codes) perms.add(com.hdung7903.erp.modules.user.entity.Permission.builder().code(c).build());
        return Role.builder().name(name).permissions(perms).build();
    }

    private SubmitLeaveRequest submit(String type, LocalDateTime s, LocalDateTime e) {
        return SubmitLeaveRequest.builder().leaveType(type).startDate(s).endDate(e).reason(" trip ").build();
    }

    private LeaveBalance balance(String total, String used) {
        BigDecimal t = new BigDecimal(total), u = new BigDecimal(used);
        return LeaveBalance.builder().user(user).year(2026).totalAllowed(t).used(u).remaining(t.subtract(u)).build();
    }

    /** First lookup misses; after insertIfAbsent the row is visible with the inserted allowance. */
    private void stubInsertThenRead(BigDecimal total) {
        when(leaveBalanceRepository.findByUserIdAndYear(user.getId(), 2026))
                .thenReturn(Optional.empty(), Optional.of(balance(total.toPlainString(), "0")));
    }

    @Test
    void concurrentFirstBalanceCreationRereadsInsteadOfFailing() {
        when(leaveBalanceRepository.insertIfAbsent(any(), eq(user.getId()), eq(2026), any()))
                .thenThrow(new org.springframework.dao.DataIntegrityViolationException("uq_user_year"));
        stubInsertThenRead(new BigDecimal("12.0"));
        LeaveBalanceDto dto = service.getMyBalance(user.getId(), 2026);
        assertEquals(0, new BigDecimal("12.0").compareTo(dto.getTotalAllowed()));
    }

    @Test
    void customRoleWithOnlyPreliminaryAuthorityIsTreatedAsPm() {
        User custom = User.builder().id(UUID.randomUUID()).fullName("Lead")
                .role(roleWith("TEAM_LEAD", "LEAVE_APPROVE_PRELIMINARY")).build();
        when(userRepository.findById(custom.getId())).thenReturn(Optional.of(custom));
        LeaveRequest req = pending();
        when(leaveRequestRepository.findByIdForUpdate(req.getId())).thenReturn(Optional.of(req));
        assertEquals("APPROVED_BY_PM", service.approveRequest(req.getId(), custom.getId(), "APPROVE", new LeaveApprovalRequest()).getStatus());
        // cannot give final approval nor cancel an already APPROVED request
        LeaveRequest done = pending();
        done.setStatus("APPROVED");
        when(leaveRequestRepository.findByIdForUpdate(done.getId())).thenReturn(Optional.of(done));
        assertThrows(IllegalStateException.class, () -> service.approveRequest(done.getId(), custom.getId(), "REJECT", new LeaveApprovalRequest()));
        assertEquals("APPROVED", done.getStatus());
    }

    @Test
    void customRoleWithLeaveApproveIsTreatedAsHrRegardlessOfName() {
        User custom = User.builder().id(UUID.randomUUID()).fullName("Boss")
                .role(roleWith("PROJECT_MANAGER", "LEAVE_APPROVE")).build();
        when(userRepository.findById(custom.getId())).thenReturn(Optional.of(custom));
        LeaveRequest req = pending();
        when(leaveRequestRepository.findByIdForUpdate(req.getId())).thenReturn(Optional.of(req));
        when(leaveBalanceRepository.findByUserIdAndYear(user.getId(), 2026)).thenReturn(Optional.of(balance("12", "0")));
        assertEquals("APPROVED", service.approveRequest(req.getId(), custom.getId(), "APPROVE", new LeaveApprovalRequest()).getStatus());
    }

    @Test
    void userWithoutAnyLeaveAuthorityCannotApprove() {
        User nobody = User.builder().id(UUID.randomUUID()).fullName("Nobody").role(roleWith("DEVELOPER")).build();
        when(userRepository.findById(nobody.getId())).thenReturn(Optional.of(nobody));
        LeaveRequest req = pending();
        when(leaveRequestRepository.findByIdForUpdate(req.getId())).thenReturn(Optional.of(req));
        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> service.approveRequest(req.getId(), nobody.getId(), "APPROVE", new LeaveApprovalRequest()));
    }

    @Test
    void defaultBalanceGrantsTwelveDaysPlusOnePerFiveYearsSeniority() {
        when(leaveBalanceRepository.findByUserIdAndYear(user.getId(), 2026)).thenReturn(Optional.empty());
        stubInsertThenRead(new BigDecimal("13.0"));
        LeaveBalanceDto dto = service.getMyBalance(user.getId(), 2026);
        assertEquals(0, new BigDecimal("13.0").compareTo(dto.getTotalAllowed()));
        assertEquals(0, dto.getRemaining().compareTo(dto.getTotalAllowed()));
        assertThrows(NoSuchElementException.class, () -> service.getMyBalance(UUID.randomUUID(), 2026));
    }

    @Test
    void fullWorkingDayCountsAsOneAndWeekendIsExcluded() {
        when(leaveBalanceRepository.findByUserIdAndYear(any(), eq(2026))).thenReturn(Optional.of(balance("12", "0")));
        // Fri 08:30 -> Mon 17:30 = Fri + Mon = 2 working days (lunch removed)
        LocalDate fri = MON.minusDays(3);
        LeaveRequestDto dto = service.submitLeaveRequest(user.getId(),
                submit("annual", fri.atTime(8, 30), MON.atTime(17, 30)));
        assertEquals(0, new BigDecimal("2.00").compareTo(dto.getTotalDays()));
        assertEquals("PENDING", dto.getStatus());
        assertEquals("ANNUAL", dto.getLeaveType());
        assertEquals("trip", dto.getReason());
    }

    @Test
    void halfDayMorningExcludesLunch() {
        LeaveRequestDto dto = service.submitLeaveRequest(user.getId(),
                submit("SICK", MON.atTime(8, 30), MON.atTime(13, 0)));
        // 08:30-12:00 = 3.5h = 210min / 480
        assertEquals(0, new BigDecimal("0.44").compareTo(dto.getTotalDays()));
    }

    @Test
    void weekendOnlyOrInvertedRangeRejected() {
        LocalDate sat = MON.minusDays(2);
        assertThrows(IllegalArgumentException.class,
                () -> service.submitLeaveRequest(user.getId(), submit("SICK", sat.atTime(9, 0), sat.plusDays(1).atTime(17, 0))));
        assertThrows(IllegalArgumentException.class,
                () -> service.submitLeaveRequest(user.getId(), submit("SICK", MON.atTime(17, 0), MON.atTime(9, 0))));
    }

    @Test
    void annualLeaveBeyondRemainingBalanceRejected() {
        when(leaveBalanceRepository.findByUserIdAndYear(user.getId(), 2026)).thenReturn(Optional.of(balance("12", "11.5")));
        assertThrows(IllegalArgumentException.class, () -> service.submitLeaveRequest(user.getId(),
                submit("ANNUAL", MON.atTime(8, 30), MON.plusDays(1).atTime(17, 30))));
        verify(leaveRequestRepository, never()).save(any());
    }

    @Test
    void unknownHandoverPersonRejectedAndKnownOneMapped() {
        var bad = submit("SICK", MON.atTime(9, 0), MON.atTime(11, 0));
        bad.setHandoverPersonId(UUID.randomUUID());
        assertThrows(NoSuchElementException.class, () -> service.submitLeaveRequest(user.getId(), bad));

        var ok = submit("SICK", MON.atTime(9, 0), MON.atTime(11, 0));
        ok.setHandoverPersonId(hr.getId());
        assertEquals(hr.getId(), service.submitLeaveRequest(user.getId(), ok).getHandoverPersonId());
    }

    @Test
    void listFiltersByStatusAndUserNewestFirst() {
        User other = User.builder().id(UUID.randomUUID()).fullName("O").build();
        LeaveRequest old = LeaveRequest.builder().user(user).createdAt(LocalDateTime.now().minusDays(2)).build();
        LeaveRequest recent = LeaveRequest.builder().user(user).createdAt(LocalDateTime.now()).build();
        LeaveRequest foreign = LeaveRequest.builder().user(other).createdAt(LocalDateTime.now()).build();
        when(leaveRequestRepository.findByStatus("PENDING")).thenReturn(List.of(old, recent, foreign));
        when(leaveRequestRepository.findAll()).thenReturn(List.of(old, foreign));

        List<LeaveRequestDto> out = service.getLeaveRequests("pending", user.getId());
        assertEquals(2, out.size());
        assertTrue(out.get(0).getCreatedAt().isAfter(out.get(1).getCreatedAt()));
        assertEquals(2, service.getLeaveRequests(" ", null).size());
    }

    private LeaveRequest pending() {
        return LeaveRequest.builder().id(UUID.randomUUID()).user(user).leaveType("ANNUAL").status("PENDING")
                .startDate(MON.atTime(8, 30)).endDate(MON.atTime(17, 30)).totalDays(new BigDecimal("2.00"))
                .createdAt(LocalDateTime.now()).build();
    }

    @Test
    void hrApprovalDeductsAnnualBalanceAndNotifies() {
        LeaveRequest req = pending();
        LeaveBalance bal = balance("12", "1");
        when(leaveRequestRepository.findByIdForUpdate(req.getId())).thenReturn(Optional.of(req));
        when(leaveBalanceRepository.findByUserIdAndYear(user.getId(), 2026)).thenReturn(Optional.of(bal));

        LeaveRequestDto dto = service.approveRequest(req.getId(), hr.getId(), "approve",
                LeaveApprovalRequest.builder().comment(" ok ").build());

        assertEquals("APPROVED", dto.getStatus());
        assertEquals(hr.getId(), dto.getApprovedById());
        assertEquals(0, new BigDecimal("3.00").compareTo(bal.getUsed()));
        assertEquals(0, new BigDecimal("9.00").compareTo(bal.getRemaining()));
        verify(notificationService).createNotification(eq(user), any(), contains("Ghi chú: ok"), eq("LEAVE_STATUS"), eq(req.getId()));
    }

    @Test
    void approvalThatWouldMakeBalanceNegativeRejected() {
        LeaveRequest req = pending();
        when(leaveRequestRepository.findByIdForUpdate(req.getId())).thenReturn(Optional.of(req));
        when(leaveBalanceRepository.findByUserIdAndYear(user.getId(), 2026)).thenReturn(Optional.of(balance("12", "11")));
        assertThrows(IllegalArgumentException.class, () -> service.approveRequest(req.getId(), hr.getId(), "APPROVE",
                new LeaveApprovalRequest()));
    }

    @Test
    void pmApprovalIsPreliminaryAndDoesNotTouchBalance() {
        LeaveRequest req = pending();
        when(leaveRequestRepository.findByIdForUpdate(req.getId())).thenReturn(Optional.of(req));
        LeaveRequestDto dto = service.approveRequest(req.getId(), pm.getId(), "APPROVE", new LeaveApprovalRequest());
        assertEquals("APPROVED_BY_PM", dto.getStatus());
        assertNull(dto.getApprovedById());
        verify(leaveBalanceRepository, never()).save(any());
    }

    @Test
    void rejectionAndNotificationFailureAreHandled() {
        LeaveRequest req = pending();
        when(leaveRequestRepository.findByIdForUpdate(req.getId())).thenReturn(Optional.of(req));
        doThrow(new RuntimeException("down")).when(notificationService).createNotification(any(), any(), any(), any(), any());
        assertEquals("REJECTED", service.approveRequest(req.getId(), hr.getId(), "REJECT", new LeaveApprovalRequest()).getStatus());
        LeaveRequest req2 = pending();
        when(leaveRequestRepository.findByIdForUpdate(req2.getId())).thenReturn(Optional.of(req2));
        assertEquals("REJECTED", service.approveRequest(req2.getId(), pm.getId(), "REJECT", new LeaveApprovalRequest()).getStatus());
        verify(approvalRepository, times(2)).save(any(LeaveRequestApproval.class));
    }

    @Test
    void approveUnknownRequestOrApprover() {
        assertThrows(NoSuchElementException.class,
                () -> service.approveRequest(UUID.randomUUID(), hr.getId(), "APPROVE", new LeaveApprovalRequest()));
        LeaveRequest req = pending();
        when(leaveRequestRepository.findByIdForUpdate(req.getId())).thenReturn(Optional.of(req));
        assertThrows(NoSuchElementException.class,
                () -> service.approveRequest(req.getId(), UUID.randomUUID(), "APPROVE", new LeaveApprovalRequest()));
    }

    private LeaveRequest withStatus(String status) {
        LeaveRequest r = pending();
        r.setStatus(status);
        return r;
    }

    private void stub(LeaveRequest r) {
        when(leaveRequestRepository.findByIdForUpdate(r.getId())).thenReturn(Optional.of(r));
    }

    @Test
    void secondApprovalOfApprovedRequestIsConflictAndDoesNotDeductAgain() {
        LeaveRequest req = withStatus("APPROVED");
        stub(req);
        assertThrows(IllegalStateException.class, () -> service.approveRequest(req.getId(), hr.getId(), "APPROVE", new LeaveApprovalRequest()));
        verify(leaveBalanceRepository, never()).save(any());
    }

    @Test
    void rejectedRequestIsTerminal() {
        LeaveRequest req = withStatus("REJECTED");
        stub(req);
        assertThrows(IllegalStateException.class, () -> service.approveRequest(req.getId(), hr.getId(), "APPROVE", new LeaveApprovalRequest()));
        assertThrows(IllegalStateException.class, () -> service.approveRequest(req.getId(), hr.getId(), "REJECT", new LeaveApprovalRequest()));
    }

    @Test
    void pmCannotApproveTwiceOrTouchApprovedRequest() {
        LeaveRequest byPm = withStatus("APPROVED_BY_PM");
        stub(byPm);
        assertThrows(IllegalStateException.class, () -> service.approveRequest(byPm.getId(), pm.getId(), "APPROVE", new LeaveApprovalRequest()));
        assertThrows(IllegalStateException.class, () -> service.approveRequest(byPm.getId(), pm.getId(), "REJECT", new LeaveApprovalRequest()));
    }

    @Test
    void hrFinalizesPmApprovedRequest() {
        LeaveRequest req = withStatus("APPROVED_BY_PM");
        stub(req);
        when(leaveBalanceRepository.findByUserIdAndYear(user.getId(), 2026)).thenReturn(Optional.of(balance("12", "0")));
        assertEquals("APPROVED", service.approveRequest(req.getId(), hr.getId(), "APPROVE", new LeaveApprovalRequest()).getStatus());
    }

    @Test
    void rejectingApprovedRequestRefundsBalance() {
        LeaveRequest req = withStatus("APPROVED");
        req.setApprovedBy(hr);
        LeaveBalance bal = balance("12", "2");
        stub(req);
        when(leaveBalanceRepository.findByUserIdAndYear(user.getId(), 2026)).thenReturn(Optional.of(bal));
        LeaveRequestDto dto = service.approveRequest(req.getId(), hr.getId(), "REJECT", new LeaveApprovalRequest());
        assertEquals("REJECTED", dto.getStatus());
        assertNull(dto.getApprovedById());
        assertEquals(0, BigDecimal.ZERO.compareTo(bal.getUsed()));
        assertEquals(0, new BigDecimal("12").compareTo(bal.getRemaining()));
    }

    @Test
    void selfApprovalIsForbidden() {
        LeaveRequest req = pending();
        req.setUser(hr);
        stub(req);
        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> service.approveRequest(req.getId(), hr.getId(), "APPROVE", new LeaveApprovalRequest()));
    }

    @Test
    void unknownActionIsBadRequest() {
        LeaveRequest req = pending();
        stub(req);
        assertThrows(IllegalArgumentException.class, () -> service.approveRequest(req.getId(), hr.getId(), "MAYBE", new LeaveApprovalRequest()));
    }

    @Test
    void submitCountsPendingAnnualRequestsAgainstBalance() {
        when(leaveBalanceRepository.findByUserIdAndYear(user.getId(), 2026)).thenReturn(Optional.of(balance("12", "0")));
        when(leaveRequestRepository.sumOpenAnnualDays(eq(user.getId()), any(), any())).thenReturn(new BigDecimal("11.5"));
        // Monday full day = 1 day, remaining 12 - 11.5 = 0.5
        assertThrows(IllegalArgumentException.class, () -> service.submitLeaveRequest(user.getId(),
                submit("ANNUAL", MON.atTime(8, 30), MON.atTime(17, 30))));
    }
}
