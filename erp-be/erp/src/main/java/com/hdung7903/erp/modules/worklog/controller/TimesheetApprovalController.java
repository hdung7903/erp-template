package com.hdung7903.erp.modules.worklog.controller;

import com.hdung7903.erp.modules.worklog.dto.TimesheetSubmissionDto;
import com.hdung7903.erp.modules.worklog.service.TimesheetApprovalService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/timesheets")
@RequiredArgsConstructor
public class TimesheetApprovalController {

    private final TimesheetApprovalService approvalService;

    @GetMapping("/me/status")
    @PreAuthorize("hasAuthority('WORKLOG_LOG')")
    public TimesheetSubmissionDto status(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate week,
            @AuthenticationPrincipal CustomUserDetails principal) {
        return approvalService.statusFor(principal.getUser(), week);
    }

    @PostMapping("/me/submit")
    @PreAuthorize("hasAuthority('WORKLOG_LOG')")
    public TimesheetSubmissionDto submit(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate week,
            @AuthenticationPrincipal CustomUserDetails principal) {
        return approvalService.submit(principal.getUser(), week, LocalDate.now());
    }

    @GetMapping("/approvals")
    @PreAuthorize("hasAuthority('TIMESHEET_APPROVE')")
    public List<TimesheetSubmissionDto> pending() {
        return approvalService.pending();
    }

    @PostMapping("/approvals/{id}/approve")
    @PreAuthorize("hasAuthority('TIMESHEET_APPROVE')")
    public TimesheetSubmissionDto approve(@PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails principal) {
        return approvalService.review(id, true, null, principal.getUser());
    }

    @PostMapping("/approvals/{id}/reject")
    @PreAuthorize("hasAuthority('TIMESHEET_APPROVE')")
    public TimesheetSubmissionDto reject(@PathVariable UUID id, @RequestBody Map<String, String> body,
                                         @AuthenticationPrincipal CustomUserDetails principal) {
        return approvalService.review(id, false, body.get("comment"), principal.getUser());
    }
}
