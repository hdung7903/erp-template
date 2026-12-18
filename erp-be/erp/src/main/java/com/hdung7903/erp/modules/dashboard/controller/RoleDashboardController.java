package com.hdung7903.erp.modules.dashboard.controller;

import com.hdung7903.erp.modules.dashboard.dto.ManagerInsightsDto;
import com.hdung7903.erp.modules.dashboard.dto.MyWorkDto;
import com.hdung7903.erp.modules.dashboard.service.RoleDashboardService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/dashboard")
@RequiredArgsConstructor
public class RoleDashboardController {

    private final RoleDashboardService roleDashboardService;

    @GetMapping("/my-work")
    public MyWorkDto myWork(@AuthenticationPrincipal CustomUserDetails principal) {
        return roleDashboardService.myWork(principal.getUser().getId(), LocalDate.now());
    }

    @GetMapping("/manager-insights")
    @PreAuthorize("hasAnyAuthority('RESOURCE_VIEW','BILLING_VIEW')")
    public ManagerInsightsDto managerInsights(@AuthenticationPrincipal CustomUserDetails principal) {
        boolean resources = has(principal, "RESOURCE_VIEW");
        boolean billing = has(principal, "BILLING_VIEW");
        return roleDashboardService.managerInsights(resources, billing, LocalDate.now());
    }

    private static boolean has(CustomUserDetails p, String authority) {
        return p.getAuthorities().stream().anyMatch(a -> authority.equals(a.getAuthority()));
    }
}
