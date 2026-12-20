package com.hdung7903.erp.modules.hrm.service;

import com.hdung7903.erp.modules.hrm.dto.*;
import com.hdung7903.erp.modules.hrm.entity.*;
import com.hdung7903.erp.modules.hrm.repository.*;
import com.hdung7903.erp.modules.notification.service.NotificationService;
import com.hdung7903.erp.modules.setting.service.SystemConfigService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class LeaveService {

    private final LeaveRequestRepository leaveRequestRepository;
    private final LeaveBalanceRepository leaveBalanceRepository;
    private final LeaveRequestApprovalRepository leaveRequestApprovalRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final SystemConfigService systemConfigService;

    @Transactional
    public LeaveBalanceDto getMyBalance(UUID userId, Integer year) {
        int targetYear = year != null ? year : LocalDate.now().getYear();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhân viên"));

        LeaveBalance balance = leaveBalanceRepository.findByUserIdAndYear(userId, targetYear)
                .orElseGet(() -> createDefaultBalanceForYear(user, targetYear));

        return mapToLeaveBalanceDto(balance);
    }

    @Transactional
    public LeaveRequestDto submitLeaveRequest(UUID userId, SubmitLeaveRequest request) {
        log.info("Submitting leave request for user: {} - Type: {}", userId, request.getLeaveType());

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhân viên"));

        User handoverPerson = null;
        if (request.getHandoverPersonId() != null) {
            handoverPerson = userRepository.findById(request.getHandoverPersonId())
                    .orElseThrow(() -> new NoSuchElementException("Không tìm thấy người bàn giao công việc"));
        }

        // --- Core Algorithm: Working Time & Lunch Parser ---
        BigDecimal totalDays = calculateActualLeaveDays(request.getStartDate(), request.getEndDate());
        if (totalDays.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Khoảng thời gian đăng ký không chứa giờ làm việc hợp lệ (ca hành chính Thứ 2 - Thứ 6)");
        }

        // Quota check for ANNUAL leave
        if ("ANNUAL".equalsIgnoreCase(request.getLeaveType())) {
            int requestYear = request.getStartDate().getYear();
            LeaveBalance balance = leaveBalanceRepository.findByUserIdAndYear(userId, requestYear)
                    .orElseGet(() -> createDefaultBalanceForYear(user, requestYear));

            BigDecimal open = leaveRequestRepository.sumOpenAnnualDays(userId,
                    LocalDate.of(requestYear, 1, 1).atStartOfDay(),
                    LocalDate.of(requestYear + 1, 1, 1).atStartOfDay());
            if (open == null) open = BigDecimal.ZERO;
            if (balance.getRemaining().subtract(open).compareTo(totalDays) < 0) {
                throw new IllegalArgumentException("Không đủ số ngày phép khả dụng. (Phép năm còn lại: " +
                        balance.getRemaining().subtract(open) + " ngày, Đơn đăng ký: " + totalDays + " ngày)");
            }
        }

        LeaveRequest leaveRequest = LeaveRequest.builder()
                .user(user)
                .leaveType(request.getLeaveType().toUpperCase())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .totalDays(totalDays)
                .reason(request.getReason().trim())
                .handoverPerson(handoverPerson)
                .status("PENDING")
                .createdAt(LocalDateTime.now())
                .build();

        LeaveRequest saved = leaveRequestRepository.save(leaveRequest);
        return mapToLeaveRequestDto(saved);
    }

    @Transactional(readOnly = true)
    public List<LeaveRequestDto> getLeaveRequests(String status, UUID onlyUserId) {
        List<LeaveRequest> requests;
        if (status != null && !status.trim().isEmpty()) {
            requests = leaveRequestRepository.findByStatus(status.toUpperCase());
        } else {
            requests = leaveRequestRepository.findAll();
        }
        return requests.stream()
                .filter(r -> onlyUserId == null || r.getUser().getId().equals(onlyUserId))
                .sorted(Comparator.comparing(LeaveRequest::getCreatedAt).reversed())
                .map(this::mapToLeaveRequestDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public LeaveRequestDto approveRequest(UUID requestId, UUID approverId, String action, LeaveApprovalRequest approvalRequest) {
        log.info("Approving leave request: {} by approver: {} - Action: {}", requestId, approverId, action);

        LeaveRequest request = leaveRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn xin nghỉ phép"));

        User approver = userRepository.findById(approverId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy người phê duyệt"));

        boolean isApprove;
        if ("APPROVE".equalsIgnoreCase(action)) {
            isApprove = true;
        } else if ("REJECT".equalsIgnoreCase(action)) {
            isApprove = false;
        } else {
            throw new IllegalArgumentException("Hành động không hợp lệ: chỉ chấp nhận APPROVE hoặc REJECT");
        }

        if (request.getUser().getId().equals(approverId)) {
            throw new org.springframework.security.access.AccessDeniedException("Không thể tự duyệt đơn nghỉ phép của chính mình");
        }

        String current = request.getStatus();
        // Decide the approval tier by permission, not role name: LEAVE_APPROVE = final (HR) tier;
        // a role holding only LEAVE_APPROVE_PRELIMINARY (any name) is limited to the preliminary tier.
        Set<String> perms = permissionCodes(approver);
        boolean isHr = perms.contains("LEAVE_APPROVE");
        if (!isHr && !perms.contains("LEAVE_APPROVE_PRELIMINARY")) {
            throw new org.springframework.security.access.AccessDeniedException("Bạn không có quyền duyệt đơn nghỉ phép");
        }
        boolean isPm = !isHr;
        String step = isPm ? "PM_PRELIMINARY" : "HR_REVIEW";
        String nextStatus;

        // State machine: PENDING -> APPROVED_BY_PM (PM) | APPROVED (HR) | REJECTED
        //                APPROVED_BY_PM -> APPROVED (HR) | REJECTED (HR)
        //                APPROVED -> REJECTED (HR cancels, balance refunded)
        //                REJECTED is terminal.
        if (isApprove) {
            if (isPm) {
                if (!"PENDING".equals(current)) {
                    throw new IllegalStateException("Đơn không ở trạng thái chờ duyệt (hiện tại: " + current + ")");
                }
                nextStatus = "APPROVED_BY_PM";
            } else {
                if (!"PENDING".equals(current) && !"APPROVED_BY_PM".equals(current)) {
                    throw new IllegalStateException("Đơn không thể duyệt từ trạng thái " + current);
                }
                nextStatus = "APPROVED";
            }
        } else {
            boolean allowed = "PENDING".equals(current)
                    || (!isPm && ("APPROVED_BY_PM".equals(current) || "APPROVED".equals(current)));
            if (!allowed) {
                throw new IllegalStateException("Đơn không thể từ chối từ trạng thái " + current);
            }
            nextStatus = "REJECTED";
        }

        boolean wasApproved = "APPROVED".equals(current);
        request.setStatus(nextStatus);
        if ("APPROVED".equals(nextStatus)) {
            request.setApprovedBy(approver);
            if ("ANNUAL".equalsIgnoreCase(request.getLeaveType())) {
                int year = request.getStartDate().getYear();
                LeaveBalance balance = leaveBalanceRepository.findByUserIdAndYear(request.getUser().getId(), year)
                        .orElseGet(() -> createDefaultBalanceForYear(request.getUser(), year));

                BigDecimal newUsed = balance.getUsed().add(request.getTotalDays());
                BigDecimal newRemaining = balance.getTotalAllowed().subtract(newUsed);

                if (newRemaining.compareTo(BigDecimal.ZERO) < 0) {
                    throw new IllegalArgumentException("Không thể duyệt. Số dư phép khả dụng của nhân viên đã bị âm.");
                }

                balance.setUsed(newUsed);
                balance.setRemaining(newRemaining);
                balance.setUpdatedAt(LocalDateTime.now());
                leaveBalanceRepository.save(balance);
            }
        } else if (wasApproved) {
            // Cancelling an already-approved request: give the deducted days back.
            request.setApprovedBy(null);
            if ("ANNUAL".equalsIgnoreCase(request.getLeaveType())) {
                int year = request.getStartDate().getYear();
                leaveBalanceRepository.findByUserIdAndYear(request.getUser().getId(), year).ifPresent(balance -> {
                    BigDecimal newUsed = balance.getUsed().subtract(request.getTotalDays()).max(BigDecimal.ZERO);
                    balance.setUsed(newUsed);
                    balance.setRemaining(balance.getTotalAllowed().subtract(newUsed));
                    balance.setUpdatedAt(LocalDateTime.now());
                    leaveBalanceRepository.save(balance);
                });
            }
        }

        LeaveRequestApproval approvalLog = LeaveRequestApproval.builder()
                .leaveRequest(request)
                .approver(approver)
                .action(isApprove ? "APPROVE" : "REJECT")
                .step(step)
                .comment(approvalRequest.getComment())
                .createdAt(LocalDateTime.now())
                .build();

        leaveRequestApprovalRepository.save(approvalLog);
        LeaveRequest savedRequest = leaveRequestRepository.save(request);

        // Notify the requester about the approval/rejection outcome
        try {
            String typeLabel = switch (savedRequest.getStatus()) {
                case "APPROVED" -> "đã được HR phê duyệt";
                case "APPROVED_BY_PM" -> "đã được PM duyệt sơ bộ, đang chờ HR duyệt cuối";
                case "REJECTED" -> "đã bị từ chối";
                default -> "đã được cập nhật trạng thái";
            };
            String content = String.format("Đơn xin nghỉ phép (%s) từ %s %s.",
                    savedRequest.getLeaveType(),
                    savedRequest.getStartDate().toLocalDate(),
                    typeLabel);
            if (approvalRequest.getComment() != null && !approvalRequest.getComment().isBlank()) {
                content += " Ghi chú: " + approvalRequest.getComment().trim();
            }
            notificationService.createNotification(
                    savedRequest.getUser(),
                    "Cập nhật đơn nghỉ phép",
                    content,
                    "LEAVE_STATUS",
                    savedRequest.getId()
            );
        } catch (Exception e) {
            log.error("Failed to send leave status notification for request {}", savedRequest.getId(), e);
        }

        return mapToLeaveRequestDto(savedRequest);
    }

    private BigDecimal calculateActualLeaveDays(LocalDateTime start, LocalDateTime end) {
        if (start == null || end == null || !start.isBefore(end)) {
            return BigDecimal.ZERO;
        }

        // Configuration: Corporate admin hours (driven by system settings)
        SystemConfigService.WorkingHoursConfig wh = systemConfigService.getWorkingHours();
        LocalTime workStart = wh.getStartHour();
        LocalTime workEnd = wh.getEndHour();
        LocalTime lunchStart = wh.getLunchStart();
        LocalTime lunchEnd = wh.getLunchEnd();
        
        long totalWorkingMinutes = 0;
        LocalDateTime cursor = start;

        while (cursor.isBefore(end)) {
            // Exclude Saturday and Sunday
            if (cursor.getDayOfWeek() != DayOfWeek.SATURDAY && cursor.getDayOfWeek() != DayOfWeek.SUNDAY) {
                LocalDateTime dayStart = cursor.toLocalDate().atStartOfDay();
                LocalDateTime dayEnd = cursor.toLocalDate().atTime(23, 59, 59);

                // Math bounds
                long startEpoch = Math.max(cursor.toEpochSecond(java.time.ZoneOffset.UTC), 
                        cursor.toLocalDate().atTime(workStart).toEpochSecond(java.time.ZoneOffset.UTC));
                long endEpoch = Math.min(end.toEpochSecond(java.time.ZoneOffset.UTC), 
                        cursor.toLocalDate().atTime(workEnd).toEpochSecond(java.time.ZoneOffset.UTC));

                if (startEpoch < endEpoch) {
                    long durationMins = (endEpoch - startEpoch) / 60;
                    
                    // Subtract lunch break
                    long lunchStartEpoch = cursor.toLocalDate().atTime(lunchStart).toEpochSecond(java.time.ZoneOffset.UTC);
                    long lunchEndEpoch = cursor.toLocalDate().atTime(lunchEnd).toEpochSecond(java.time.ZoneOffset.UTC);
                    
                    long overlapStart = Math.max(startEpoch, lunchStartEpoch);
                    long overlapEnd = Math.min(endEpoch, lunchEndEpoch);
                    if (overlapStart < overlapEnd) {
                        durationMins -= (overlapEnd - overlapStart) / 60;
                    }

                    totalWorkingMinutes += Math.max(0, durationMins);
                }
            }

            // Move to next day start
            cursor = cursor.toLocalDate().plusDays(1).atStartOfDay();
        }

        // 8 hours standard work day = 480 minutes
        return new BigDecimal(totalWorkingMinutes)
                .divide(new BigDecimal("480.0"), 2, RoundingMode.HALF_UP);
    }

    private static Set<String> permissionCodes(User u) {
        if (u.getRole() == null || u.getRole().getPermissions() == null) return Set.of();
        return u.getRole().getPermissions().stream()
                .map(com.hdung7903.erp.modules.user.entity.Permission::getCode)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
    }

    /**
     * Creates the first balance of a year. Concurrent first requests would collide on uq_user_year, so the
     * insert is idempotent (ON CONFLICT DO NOTHING, which also waits for an in-flight winner) and the row is
     * then re-read under lock. A DataIntegrityViolationException is tolerated the same way.
     */
    private LeaveBalance createDefaultBalanceForYear(User user, int year) {
        // Base allowed leave is 12 days
        int seniorityYears = Math.max(0, year - user.getJoinDate().getYear());
        int seniorityDays = seniorityYears / 5;
        BigDecimal totalAllowed = new BigDecimal("12.0").add(new BigDecimal(seniorityDays));
        try {
            leaveBalanceRepository.insertIfAbsent(UUID.randomUUID(), user.getId(), year, totalAllowed);
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            log.debug("Leave balance for user {} year {} created concurrently, re-reading", user.getId(), year);
        }
        return leaveBalanceRepository.findByUserIdAndYear(user.getId(), year)
                .orElseThrow(() -> new IllegalStateException("Không thể khởi tạo số dư phép năm " + year));
    }

    private LeaveBalanceDto mapToLeaveBalanceDto(LeaveBalance balance) {
        return LeaveBalanceDto.builder()
                .id(balance.getId())
                .userId(balance.getUser().getId())
                .year(balance.getYear())
                .totalAllowed(balance.getTotalAllowed())
                .used(balance.getUsed())
                .remaining(balance.getRemaining())
                .build();
    }

    private LeaveRequestDto mapToLeaveRequestDto(LeaveRequest request) {
        return LeaveRequestDto.builder()
                .id(request.getId())
                .userId(request.getUser().getId())
                .employeeName(request.getUser().getFullName())
                .leaveType(request.getLeaveType())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .totalDays(request.getTotalDays())
                .reason(request.getReason())
                .handoverPersonId(request.getHandoverPerson() != null ? request.getHandoverPerson().getId() : null)
                .handoverPersonName(request.getHandoverPerson() != null ? request.getHandoverPerson().getFullName() : null)
                .status(request.getStatus())
                .approvedById(request.getApprovedBy() != null ? request.getApprovedBy().getId() : null)
                .approvedByName(request.getApprovedBy() != null ? request.getApprovedBy().getFullName() : null)
                .createdAt(request.getCreatedAt())
                .build();
    }
}
