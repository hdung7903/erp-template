package com.hdung7903.erp.modules.worklog.service;

import com.hdung7903.erp.modules.notification.service.NotificationService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.worklog.dto.TimesheetSubmissionDto;
import com.hdung7903.erp.modules.worklog.entity.TimesheetSubmission;
import com.hdung7903.erp.modules.worklog.entity.WorkLog;
import com.hdung7903.erp.modules.worklog.repository.TimesheetSubmissionRepository;
import com.hdung7903.erp.modules.worklog.repository.WorkLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

@Service
@RequiredArgsConstructor
public class TimesheetApprovalService {

    private final TimesheetSubmissionRepository submissionRepository;
    private final WorkLogRepository workLogRepository;
    private final NotificationService notificationService;
    private final com.hdung7903.erp.modules.user.repository.UserRepository userRepository;

    public static LocalDate weekStartOf(LocalDate date) {
        return date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    @Transactional(readOnly = true)
    public TimesheetSubmissionDto statusFor(User user, LocalDate anyDayInWeek) {
        LocalDate week = weekStartOf(anyDayInWeek);
        return submissionRepository.findByUserIdAndWeekStart(user.getId(), week)
                .map(this::toDto)
                .orElseGet(() -> TimesheetSubmissionDto.builder().userId(user.getId()).userName(user.getFullName())
                        .weekStart(week).status("NONE").totalHours(BigDecimal.ZERO).build());
    }

    @Transactional
    public TimesheetSubmissionDto submit(User user, LocalDate anyDayInWeek, LocalDate today) {
        LocalDate week = weekStartOf(anyDayInWeek);
        if (week.isAfter(weekStartOf(today))) {
            throw new IllegalArgumentException("Không thể nộp timesheet của tuần chưa bắt đầu.");
        }
        BigDecimal total = workLogRepository.findByUserInRange(user.getId(), week, week.plusDays(6)).stream()
                .map(WorkLog::getHours).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (total.signum() == 0) {
            throw new IllegalArgumentException("Tuần này chưa có giờ làm nào để nộp.");
        }
        TimesheetSubmission s = submissionRepository.findByUserIdAndWeekStart(user.getId(), week)
                .orElseGet(() -> TimesheetSubmission.builder().user(user).weekStart(week).build());
        if (s.getId() != null && !TimesheetSubmission.REJECTED.equals(s.getStatus())) {
            throw new IllegalStateException("Timesheet tuần này đã được nộp (" + s.getStatus() + ").");
        }
        s.setStatus(TimesheetSubmission.SUBMITTED);
        s.setTotalHours(total);
        s.setSubmittedAt(LocalDateTime.now());
        s.setReviewedBy(null);
        s.setReviewedAt(null);
        s.setReviewComment(null);
        TimesheetSubmission saved = submissionRepository.save(s);
        for (User approver : userRepository.findByRole_NameIn(List.of("ADMIN", "PROJECT_MANAGER"))) {
            if (approver.getId().equals(user.getId())) continue;
            notificationService.createNotification(approver, "Timesheet chờ duyệt",
                    user.getFullName() + " đã nộp timesheet tuần " + week + " (" + total.stripTrailingZeros().toPlainString() + " giờ).",
                    "TIMESHEET", saved.getId());
        }
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public List<TimesheetSubmissionDto> pending() {
        return submissionRepository.findByStatusWithUser(TimesheetSubmission.SUBMITTED).stream().map(this::toDto).toList();
    }

    @Transactional
    public TimesheetSubmissionDto review(UUID id, boolean approve, String comment, User reviewer) {
        TimesheetSubmission s = submissionRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Bản nộp timesheet không tồn tại."));
        if (!TimesheetSubmission.SUBMITTED.equals(s.getStatus())) {
            throw new IllegalStateException("Timesheet này không ở trạng thái chờ duyệt.");
        }
        if (s.getUser().getId().equals(reviewer.getId())) {
            throw new AccessDeniedException("Bạn không thể tự duyệt timesheet của chính mình.");
        }
        if (!approve && (comment == null || comment.isBlank())) {
            throw new IllegalArgumentException("Cần nhập lý do khi từ chối timesheet.");
        }
        s.setStatus(approve ? TimesheetSubmission.APPROVED : TimesheetSubmission.REJECTED);
        s.setReviewedBy(reviewer);
        s.setReviewedAt(LocalDateTime.now());
        s.setReviewComment(comment == null || comment.isBlank() ? null : comment.trim());
        TimesheetSubmission saved = submissionRepository.save(s);

        notificationService.createNotification(s.getUser(),
                approve ? "Timesheet đã được duyệt" : "Timesheet bị từ chối",
                "Timesheet tuần " + s.getWeekStart() + (approve ? " đã được duyệt." : " bị từ chối: " + saved.getReviewComment()
                        + " Bạn có thể chỉnh sửa và nộp lại."),
                "TIMESHEET", s.getId());
        return toDto(saved);
    }

    /** Worklogs of a submitted or approved week are read-only. */
    @Transactional(readOnly = true)
    public boolean isLocked(UUID userId, LocalDate workDate) {
        return submissionRepository.existsByUserIdAndWeekStartAndStatusIn(userId, weekStartOf(workDate),
                List.of(TimesheetSubmission.SUBMITTED, TimesheetSubmission.APPROVED));
    }

    private TimesheetSubmissionDto toDto(TimesheetSubmission s) {
        return TimesheetSubmissionDto.builder().id(s.getId()).userId(s.getUser().getId()).userName(s.getUser().getFullName())
                .weekStart(s.getWeekStart()).status(s.getStatus()).totalHours(s.getTotalHours())
                .submittedAt(s.getSubmittedAt()).reviewComment(s.getReviewComment())
                .reviewedByName(s.getReviewedBy() != null ? s.getReviewedBy().getFullName() : null).build();
    }
}
