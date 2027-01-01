package com.hdung7903.erp.modules.project.controller;

import com.hdung7903.erp.modules.project.dto.BurndownResponse;
import com.hdung7903.erp.modules.project.dto.SprintDto;
import com.hdung7903.erp.modules.project.dto.SprintReportDto;
import com.hdung7903.erp.modules.project.dto.UpdateSprintRequest;
import com.hdung7903.erp.modules.project.dto.VelocityPointDto;
import com.hdung7903.erp.modules.project.service.SprintReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class SprintController {

    private final SprintReportService sprintReportService;
    private final com.hdung7903.erp.modules.project.service.SprintService sprintService;
    private final com.hdung7903.erp.shared.websocket.RealtimeBroadcaster realtime;
    private final com.hdung7903.erp.modules.project.service.ProjectAccessService access;

    @PostMapping("/projects/{projectId}/sprints")
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('SPRINT_CREATE')")
    public ResponseEntity<SprintDto> createSprint(@PathVariable UUID projectId,
            @jakarta.validation.Valid @RequestBody com.hdung7903.erp.modules.project.dto.CreateSprintRequest request,
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.hdung7903.erp.shared.security.CustomUserDetails user) {
        access.assertCanAccess(projectId, user);
        return ResponseEntity.status(org.springframework.http.HttpStatus.CREATED)
                .body(sprintService.createSprint(projectId, request));
    }

    @PatchMapping("/sprints/{sprintId}")
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('SPRINT_CREATE')")
    public ResponseEntity<SprintDto> updateSprint(@PathVariable UUID sprintId,
            @jakarta.validation.Valid @RequestBody UpdateSprintRequest request,
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.hdung7903.erp.shared.security.CustomUserDetails user) {
        access.assertCanAccess(sprintService.projectIdOf(sprintId), user);
        SprintDto s = sprintService.updateSprint(sprintId, request);
        realtime.sprintChanged(s.getProjectId(), s.getId(), "UPDATED");
        return ResponseEntity.ok(s);
    }

    @DeleteMapping("/sprints/{sprintId}")
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('SPRINT_CREATE')")
    public ResponseEntity<Void> deleteSprint(@PathVariable UUID sprintId,
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.hdung7903.erp.shared.security.CustomUserDetails user) {
        UUID projectId = sprintService.projectIdOf(sprintId);
        access.assertCanAccess(projectId, user);
        sprintService.deleteSprint(sprintId, user.getUser());
        realtime.sprintChanged(projectId, sprintId, "DELETED");
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/sprints/{sprintId}/report")
    public ResponseEntity<SprintReportDto> getSprintReport(@PathVariable UUID sprintId,
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.hdung7903.erp.shared.security.CustomUserDetails user) {
        access.assertCanAccess(sprintReportService.projectIdOfSprint(sprintId), user);
        return ResponseEntity.ok(sprintReportService.getSprintReport(sprintId));
    }

    @PostMapping("/sprints/{sprintId}/start")
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('SPRINT_START')")
    public ResponseEntity<SprintDto> startSprint(@PathVariable UUID sprintId,
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.hdung7903.erp.shared.security.CustomUserDetails user) {
        access.assertCanAccess(sprintService.projectIdOf(sprintId), user);
        SprintDto s = sprintService.startSprint(sprintId);
        realtime.sprintChanged(s.getProjectId(), s.getId(), "STARTED");
        return ResponseEntity.ok(s);
    }

    @PostMapping("/sprints/{sprintId}/complete")
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('SPRINT_START')")
    public ResponseEntity<SprintDto> completeSprint(@PathVariable UUID sprintId,
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.hdung7903.erp.shared.security.CustomUserDetails user,
            @RequestBody(required = false) com.hdung7903.erp.modules.project.dto.CompleteSprintRequest request) {
        access.assertCanAccess(sprintService.projectIdOf(sprintId), user);
        SprintDto s = sprintService.completeSprint(sprintId, request);
        realtime.sprintChanged(s.getProjectId(), s.getId(), "COMPLETED");
        return ResponseEntity.ok(s);
    }

    @GetMapping("/projects/{projectId}/sprints")
    public ResponseEntity<List<SprintDto>> getSprints(@PathVariable UUID projectId,
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.hdung7903.erp.shared.security.CustomUserDetails user) {
        access.assertCanAccess(projectId, user);
        return ResponseEntity.ok(sprintReportService.getSprints(projectId));
    }

    @GetMapping("/projects/{projectId}/reports/velocity")
    public ResponseEntity<List<VelocityPointDto>> getVelocity(@PathVariable UUID projectId,
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.hdung7903.erp.shared.security.CustomUserDetails user) {
        access.assertCanAccess(projectId, user);
        return ResponseEntity.ok(sprintReportService.getVelocity(projectId));
    }

    @GetMapping("/sprints/{sprintId}/reports/burndown")
    public ResponseEntity<BurndownResponse> getBurndown(@PathVariable UUID sprintId,
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.hdung7903.erp.shared.security.CustomUserDetails user) {
        access.assertCanAccess(sprintReportService.projectIdOfSprint(sprintId), user);
        return ResponseEntity.ok(sprintReportService.getBurndown(sprintId));
    }
}
