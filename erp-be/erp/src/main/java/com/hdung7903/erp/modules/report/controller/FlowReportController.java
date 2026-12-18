package com.hdung7903.erp.modules.report.controller;

import com.hdung7903.erp.modules.report.dto.CumulativeFlowDto;
import com.hdung7903.erp.modules.report.dto.CycleTimeDto;
import com.hdung7903.erp.modules.report.service.FlowReportService;
import com.hdung7903.erp.modules.project.service.ProjectAccessService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/reports")
@RequiredArgsConstructor
public class FlowReportController {

    private final FlowReportService flowReportService;
    private final ProjectAccessService access;

    @GetMapping("/cfd")
    public CumulativeFlowDto cfd(@PathVariable UUID projectId, @RequestParam(defaultValue = "30") int days,
                                     @AuthenticationPrincipal CustomUserDetails user) {
        access.assertCanAccess(projectId, user);
        return flowReportService.cumulativeFlow(projectId, days, LocalDate.now());
    }

    @GetMapping("/cycle-time")
    public CycleTimeDto cycleTime(@PathVariable UUID projectId, @RequestParam(defaultValue = "90") int days,
                                     @AuthenticationPrincipal CustomUserDetails user) {
        access.assertCanAccess(projectId, user);
        return flowReportService.cycleTime(projectId, days, LocalDate.now());
    }
}
