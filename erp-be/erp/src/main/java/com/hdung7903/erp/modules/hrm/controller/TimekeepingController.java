package com.hdung7903.erp.modules.hrm.controller;

import com.hdung7903.erp.modules.hrm.dto.PunchTimeRequest;
import com.hdung7903.erp.modules.hrm.dto.TimekeepingDto;
import com.hdung7903.erp.modules.hrm.service.TimekeepingService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/hrm/timekeeping")
@RequiredArgsConstructor
@Slf4j
public class TimekeepingController {

    private final TimekeepingService timekeepingService;

    @PostMapping("/punch")
    public ResponseEntity<TimekeepingDto> punchTime(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody PunchTimeRequest request,
            HttpServletRequest httpServletRequest
    ) {
        String clientIp = getClientIp(httpServletRequest);
        TimekeepingDto dto = timekeepingService.punchTime(userDetails.getUser().getId(), request, clientIp);
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/history")
    public ResponseEntity<List<TimekeepingDto>> getMyHistory(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        List<TimekeepingDto> logs = timekeepingService.getMyHistory(userDetails.getUser().getId(), startDate, endDate);
        return ResponseEntity.ok(logs);
    }

    /**
     * Client IP as resolved by the servlet container. Forwarded headers are only honoured from
     * trusted reverse proxies (server.forward-headers-strategy=native), so users cannot spoof
     * an office IP by sending their own X-Forwarded-For header.
     */
    private String getClientIp(HttpServletRequest request) {
        return request.getRemoteAddr();
    }
}
