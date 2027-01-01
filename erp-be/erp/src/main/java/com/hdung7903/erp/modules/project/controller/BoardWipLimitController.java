package com.hdung7903.erp.modules.project.controller;

import com.hdung7903.erp.modules.project.dto.BoardWipLimitsDto;
import com.hdung7903.erp.modules.project.dto.UpdateWipLimitsRequest;
import com.hdung7903.erp.modules.project.service.BoardWipLimitService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/board/wip-limits")
@RequiredArgsConstructor
public class BoardWipLimitController {

    private final BoardWipLimitService service;

    /** Project members (or PROJECT_EDIT holders) may read; the service enforces membership. */
    @GetMapping
    public ResponseEntity<BoardWipLimitsDto> getWipLimits(@PathVariable UUID projectId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(service.get(projectId, user));
    }

    /** PROJECT_EDIT or a project lead (SCRUM_MASTER / PRODUCT_OWNER); enforced in the service. */
    @PutMapping
    public ResponseEntity<BoardWipLimitsDto> updateWipLimits(@PathVariable UUID projectId,
            @Valid @RequestBody UpdateWipLimitsRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(service.replace(projectId, request, user));
    }
}
