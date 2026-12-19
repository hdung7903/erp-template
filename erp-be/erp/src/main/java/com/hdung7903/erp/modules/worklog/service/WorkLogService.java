package com.hdung7903.erp.modules.worklog.service;

import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.repository.ProjectMemberRepository;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.worklog.dto.CreateWorkLogRequest;
import com.hdung7903.erp.modules.worklog.dto.TimesheetDto;
import com.hdung7903.erp.modules.worklog.dto.WorkLogDto;
import com.hdung7903.erp.modules.worklog.entity.WorkLog;
import com.hdung7903.erp.modules.worklog.repository.WorkLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WorkLogService {

    static final BigDecimal MAX_HOURS_PER_DAY = BigDecimal.valueOf(24);
    static final long MAX_RANGE_DAYS = 92;

    private final WorkLogRepository workLogRepository;
    private final IssueRepository issueRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final com.hdung7903.erp.modules.worklog.repository.TimesheetSubmissionRepository submissionRepository;
    private final com.hdung7903.erp.shared.audit.AuditLogService auditLogService;

    @Transactional
    public WorkLogDto logWork(UUID issueId, CreateWorkLogRequest request, User user) {
        Issue issue = issueRepository.findById(issueId)
                .orElseThrow(() -> new NoSuchElementException("Công việc không tồn tại."));

        boolean isAssignee = issue.getAssignee() != null && issue.getAssignee().getId().equals(user.getId());
        boolean isMember = projectMemberRepository.existsByProjectIdAndUserId(issue.getProject().getId(), user.getId());
        if (!isAssignee && !isMember) {
            throw new AccessDeniedException("Bạn không phải thành viên dự án nên không thể ghi nhận giờ cho công việc này.");
        }

        assertWeekEditable(user.getId(), request.getWorkDate());
        BigDecimal loggedThatDay = workLogRepository.sumHoursByUserAndDate(user.getId(), request.getWorkDate());
        if (loggedThatDay.add(request.getHours()).compareTo(MAX_HOURS_PER_DAY) > 0) {
            throw new IllegalArgumentException("Tổng số giờ ghi nhận trong ngày " + request.getWorkDate()
                    + " vượt quá 24 giờ (đã ghi nhận " + loggedThatDay.stripTrailingZeros().toPlainString() + " giờ).");
        }

        WorkLog saved = workLogRepository.save(WorkLog.builder()
                .issue(issue)
                .user(user)
                .workDate(request.getWorkDate())
                .hours(request.getHours())
                .description(request.getDescription() != null ? request.getDescription().trim() : null)
                .build());

        syncActualHours(issue);
        return toDto(saved);
    }

    @Transactional
    public void deleteWorkLog(UUID workLogId, User user, boolean canManageAll) {
        WorkLog workLog = workLogRepository.findById(workLogId)
                .orElseThrow(() -> new NoSuchElementException("Bản ghi giờ làm không tồn tại."));
        if (!canManageAll && !workLog.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("Bạn chỉ có thể xóa bản ghi giờ làm của chính mình.");
        }
        assertWeekEditable(workLog.getUser().getId(), workLog.getWorkDate());
        Issue issue = workLog.getIssue();
        UUID ownerId = workLog.getUser().getId();
        String details = String.format("%s đã xóa bản ghi giờ làm của %s: %s giờ, công việc %s, ngày %s.",
                user.getEmail(), workLog.getUser().getEmail() != null ? workLog.getUser().getEmail() : workLog.getUser().getFullName(),
                workLog.getHours().stripTrailingZeros().toPlainString(), issue.getIssueKey(), workLog.getWorkDate());
        workLogRepository.delete(workLog);
        workLogRepository.flush();
        syncActualHours(issue);
        auditLogService.saveLog(user.getId(), user.getEmail(), "DELETE_WORKLOG", "WorkLog", workLogId,
                details + (ownerId.equals(user.getId()) ? "" : " (xóa hộ người khác)"));
    }


    private void assertWeekEditable(UUID userId, LocalDate workDate) {
        LocalDate week = TimesheetApprovalService.weekStartOf(workDate);
        if (submissionRepository.existsByUserIdAndWeekStartAndStatusIn(userId, week,
                List.of("SUBMITTED", "APPROVED"))) {
            throw new IllegalStateException("Timesheet tuần " + week + " đã được nộp hoặc duyệt nên không thể thay đổi giờ làm.");
        }
    }
    @Transactional(readOnly = true)
    public UUID projectIdOfWorkLog(UUID workLogId) {
        return workLogRepository.findById(workLogId)
                .orElseThrow(() -> new NoSuchElementException("Bản ghi giờ làm không tồn tại."))
                .getIssue().getProject().getId();
    }

    @Transactional(readOnly = true)
    public UUID projectIdOfIssue(UUID issueId) {
        return issueRepository.findById(issueId)
                .orElseThrow(() -> new NoSuchElementException("Công việc không tồn tại."))
                .getProject().getId();
    }

    @Transactional(readOnly = true)
    public List<WorkLogDto> getIssueWorkLogs(UUID issueId) {
        if (!issueRepository.existsById(issueId)) {
            throw new NoSuchElementException("Công việc không tồn tại.");
        }
        return workLogRepository.findByIssueId(issueId).stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public TimesheetDto getMyTimesheet(User user, LocalDate from, LocalDate to) {
        validateRange(from, to);
        List<WorkLog> logs = workLogRepository.findByUserInRange(user.getId(), from, to);
        return buildTimesheet(from, to, logs, false);
    }

    @Transactional(readOnly = true)
    public TimesheetDto getProjectTimesheet(UUID projectId, LocalDate from, LocalDate to, User viewer, boolean canViewAll) {
        validateRange(from, to);
        if (!projectRepository.existsById(projectId)) {
            throw new NoSuchElementException("Dự án không tồn tại.");
        }
        if (!canViewAll && !isProjectLead(projectId, viewer)) {
            throw new AccessDeniedException("Chỉ PM / Scrum Master / Product Owner của dự án mới xem được timesheet toàn dự án.");
        }
        List<WorkLog> logs = workLogRepository.findByProjectInRange(projectId, from, to);
        return buildTimesheet(from, to, logs, true);
    }

    private boolean isProjectLead(UUID projectId, User user) {
        return projectMemberRepository.findByProjectId(projectId).stream()
                .anyMatch(m -> m.getUser().getId().equals(user.getId())
                        && Set.of("SCRUM_MASTER", "PRODUCT_OWNER").contains(m.getProjectRole()));
    }

    private void syncActualHours(Issue issue) {
        issue.setActualHours(workLogRepository.sumHoursByIssueId(issue.getId()));
        issueRepository.save(issue);
    }

    private static void validateRange(LocalDate from, LocalDate to) {
        if (from == null || to == null) {
            throw new IllegalArgumentException("Vui lòng chọn khoảng thời gian (from, to).");
        }
        if (to.isBefore(from)) {
            throw new IllegalArgumentException("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.");
        }
        if (ChronoUnit.DAYS.between(from, to) > MAX_RANGE_DAYS) {
            throw new IllegalArgumentException("Khoảng thời gian tối đa là " + MAX_RANGE_DAYS + " ngày.");
        }
    }

    private TimesheetDto buildTimesheet(LocalDate from, LocalDate to, List<WorkLog> logs, boolean includeCost) {
        Map<LocalDate, BigDecimal> byDate = new TreeMap<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            byDate.put(d, BigDecimal.ZERO);
        }
        logs.forEach(l -> byDate.merge(l.getWorkDate(), l.getHours(), BigDecimal::add));

        Map<UUID, List<WorkLog>> byUser = logs.stream()
                .collect(Collectors.groupingBy(l -> l.getUser().getId(), LinkedHashMap::new, Collectors.toList()));

        List<TimesheetDto.MemberSummary> members = byUser.values().stream().map(userLogs -> {
            User u = userLogs.get(0).getUser();
            BigDecimal hours = sum(userLogs, WorkLog::getHours);
            BigDecimal rate = includeCost && u.getLevel() != null && u.getLevel().getHourlyRate() != null
                    ? u.getLevel().getHourlyRate() : null;
            return TimesheetDto.MemberSummary.builder()
                    .userId(u.getId())
                    .userName(u.getFullName())
                    .levelName(u.getLevel() != null ? u.getLevel().getName() : null)
                    .hours(hours)
                    .hourlyRate(rate)
                    .cost(rate != null ? rate.multiply(hours).setScale(0, RoundingMode.HALF_UP) : null)
                    .build();
        }).sorted(Comparator.comparing(TimesheetDto.MemberSummary::getHours).reversed()).toList();

        BigDecimal totalCost = includeCost
                ? members.stream().map(m -> m.getCost() != null ? m.getCost() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                : null;

        return TimesheetDto.builder()
                .from(from)
                .to(to)
                .totalHours(sum(logs, WorkLog::getHours))
                .totalCost(totalCost)
                .hoursByDate(byDate)
                .members(members)
                .entries(logs.stream().map(this::toDto).toList())
                .build();
    }

    private static <T> BigDecimal sum(Collection<T> items, Function<T, BigDecimal> f) {
        return items.stream().map(f).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private WorkLogDto toDto(WorkLog w) {
        Issue issue = w.getIssue();
        return WorkLogDto.builder()
                .id(w.getId())
                .issueId(issue.getId())
                .issueKey(issue.getIssueKey())
                .issueTitle(issue.getTitle())
                .projectId(issue.getProject().getId())
                .projectKey(issue.getProject().getProjectKey())
                .userId(w.getUser().getId())
                .userName(w.getUser().getFullName())
                .workDate(w.getWorkDate())
                .hours(w.getHours())
                .description(w.getDescription())
                .createdAt(w.getCreatedAt())
                .build();
    }
}
