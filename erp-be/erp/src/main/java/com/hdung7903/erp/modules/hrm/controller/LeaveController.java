package com.hdung7903.erp.modules.hrm.controller;

import com.hdung7903.erp.modules.hrm.dto.*;
import com.hdung7903.erp.modules.hrm.service.LeaveService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/hrm/leaves")
@RequiredArgsConstructor
public class LeaveController {

    private final LeaveService leaveService;

    @GetMapping("/balance")
    public ResponseEntity<LeaveBalanceDto> getMyBalance(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) Integer year
    ) {
        LeaveBalanceDto balance = leaveService.getMyBalance(userDetails.getUser().getId(), year);
        return ResponseEntity.ok(balance);
    }

    @PostMapping("/requests")
    public ResponseEntity<LeaveRequestDto> submitLeaveRequest(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody SubmitLeaveRequest request
    ) {
        LeaveRequestDto created = leaveService.submitLeaveRequest(userDetails.getUser().getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/requests")
    public ResponseEntity<List<LeaveRequestDto>> getLeaveRequests(
            @RequestParam(required = false) String status,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        // HR sees everyone's requests; everybody else sees only their own
        boolean seesAll = userDetails.getAuthorities().stream().anyMatch(a -> "HRM_VIEW".equals(a.getAuthority()));
        List<LeaveRequestDto> requests = leaveService.getLeaveRequests(status, seesAll ? null : userDetails.getUser().getId());
        return ResponseEntity.ok(requests);
    }

    @PostMapping("/requests/{id}/approve")
    @PreAuthorize("hasAnyAuthority('LEAVE_APPROVE_PRELIMINARY', 'LEAVE_APPROVE')")
    public ResponseEntity<LeaveRequestDto> approveRequest(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam String action, // APPROVE or REJECT
            @RequestBody LeaveApprovalRequest approvalRequest
    ) {
        LeaveRequestDto dto = leaveService.approveRequest(id, userDetails.getUser().getId(), action, approvalRequest);
        return ResponseEntity.ok(dto);
    }
}
