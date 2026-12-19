package com.hdung7903.erp.modules.worklog.service;

import com.hdung7903.erp.modules.notification.service.NotificationService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import com.hdung7903.erp.modules.worklog.dto.TimesheetSubmissionDto;
import com.hdung7903.erp.modules.worklog.entity.TimesheetSubmission;
import com.hdung7903.erp.modules.worklog.entity.WorkLog;
import com.hdung7903.erp.modules.worklog.repository.TimesheetSubmissionRepository;
import com.hdung7903.erp.modules.worklog.repository.WorkLogRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TimesheetApprovalServiceTest {

    // Wednesday; its week starts Monday 2030-01-07
    static final LocalDate TODAY = LocalDate.of(2030, 1, 9);
    static final LocalDate MONDAY = LocalDate.of(2030, 1, 7);

    @Mock TimesheetSubmissionRepository submissionRepository;
    @Mock WorkLogRepository workLogRepository;
    @Mock NotificationService notificationService;
    @Mock UserRepository userRepository;
    @InjectMocks TimesheetApprovalService service;

    User dev;
    User pm;

    @BeforeEach
    void setUp() {
        dev = User.builder().id(UUID.randomUUID()).fullName("Dev").build();
        pm = User.builder().id(UUID.randomUUID()).fullName("PM").build();
    }

    private void hours(double h) {
        when(workLogRepository.findByUserInRange(dev.getId(), MONDAY, MONDAY.plusDays(6)))
                .thenReturn(List.of(WorkLog.builder().hours(BigDecimal.valueOf(h)).build()));
    }

    @Test
    void weekStartIsAlwaysMonday() {
        assertEquals(MONDAY, TimesheetApprovalService.weekStartOf(TODAY));
        assertEquals(MONDAY, TimesheetApprovalService.weekStartOf(MONDAY.plusDays(6)));
    }

    @Test
    void submitStoresTotalAndAcceptsAnyDayOfWeek() {
        hours(32);
        when(submissionRepository.findByUserIdAndWeekStart(dev.getId(), MONDAY)).thenReturn(Optional.empty());
        when(submissionRepository.save(any())).thenAnswer(i -> {
            TimesheetSubmission saved = i.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });
        when(userRepository.findByRole_NameIn(any())).thenReturn(List.of(pm, dev));

        TimesheetSubmissionDto dto = service.submit(dev, TODAY, TODAY);

        // approvers hear about it; the submitter does not notify themselves
        verify(notificationService).createNotification(eq(pm), eq("Timesheet chờ duyệt"), anyString(), eq("TIMESHEET"), any());
        verify(notificationService, never()).createNotification(eq(dev), eq("Timesheet chờ duyệt"), anyString(), anyString(), any());
        assertEquals("SUBMITTED", dto.getStatus());
        assertEquals(0, BigDecimal.valueOf(32).compareTo(dto.getTotalHours()));
        assertEquals(MONDAY, dto.getWeekStart());
    }

    @Test
    void cannotSubmitFutureWeekEmptyWeekOrTwice() {
        assertThrows(IllegalArgumentException.class, () -> service.submit(dev, TODAY.plusWeeks(1), TODAY));

        when(workLogRepository.findByUserInRange(dev.getId(), MONDAY, MONDAY.plusDays(6))).thenReturn(List.of());
        assertThrows(IllegalArgumentException.class, () -> service.submit(dev, TODAY, TODAY));

        hours(8);
        TimesheetSubmission existing = TimesheetSubmission.builder().id(UUID.randomUUID()).user(dev).weekStart(MONDAY)
                .status("APPROVED").totalHours(BigDecimal.TEN).build();
        when(submissionRepository.findByUserIdAndWeekStart(dev.getId(), MONDAY)).thenReturn(Optional.of(existing));
        assertThrows(IllegalStateException.class, () -> service.submit(dev, TODAY, TODAY));
    }

    @Test
    void rejectedWeekCanBeResubmitted() {
        hours(40);
        TimesheetSubmission rejected = TimesheetSubmission.builder().id(UUID.randomUUID()).user(dev).weekStart(MONDAY)
                .status("REJECTED").totalHours(BigDecimal.TEN).reviewComment("thiếu giờ").reviewedBy(pm).build();
        when(submissionRepository.findByUserIdAndWeekStart(dev.getId(), MONDAY)).thenReturn(Optional.of(rejected));
        when(submissionRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        TimesheetSubmissionDto dto = service.submit(dev, TODAY, TODAY);

        assertEquals("SUBMITTED", dto.getStatus());
        assertNull(dto.getReviewComment());
        assertNull(dto.getReviewedByName());
    }

    @Test
    void reviewRules() {
        TimesheetSubmission s = TimesheetSubmission.builder().id(UUID.randomUUID()).user(dev).weekStart(MONDAY)
                .status("SUBMITTED").totalHours(BigDecimal.TEN).build();
        when(submissionRepository.findById(s.getId())).thenReturn(Optional.of(s));

        assertThrows(AccessDeniedException.class, () -> service.review(s.getId(), true, null, dev));
        assertThrows(IllegalArgumentException.class, () -> service.review(s.getId(), false, "  ", pm));

        when(submissionRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        assertEquals("APPROVED", service.review(s.getId(), true, null, pm).getStatus());
        verify(notificationService).createNotification(eq(dev), any(), any(), eq("TIMESHEET"), eq(s.getId()));
        assertThrows(IllegalStateException.class, () -> service.review(s.getId(), true, null, pm));
    }

    @Test
    void lockedWhenSubmittedOrApproved() {
        when(submissionRepository.existsByUserIdAndWeekStartAndStatusIn(eq(dev.getId()), eq(MONDAY), any())).thenReturn(true);
        assertTrue(service.isLocked(dev.getId(), TODAY));
    }
}
