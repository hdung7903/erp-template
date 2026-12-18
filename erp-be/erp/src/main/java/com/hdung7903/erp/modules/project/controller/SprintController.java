package com.hdung7903.erp.modules.project.controller;

import com.hdung7903.erp.modules.project.dto.BurndownResponse;
import com.hdung7903.erp.modules.project.dto.SprintDto;
import com.hdung7903.erp.modules.project.dto.VelocityPointDto;
import com.hdung7903.erp.modules.project.service.SprintReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SprintController {

    private final SprintReportService sprintReportService;

    @GetMapping("/projects/{projectId}/sprints")
    public ResponseEntity<List<SprintDto>> getSprints(@PathVariable UUID projectId) {
        return ResponseEntity.ok(sprintReportService.getSprints(projectId));
    }

    @GetMapping("/projects/{projectId}/reports/velocity")
    public ResponseEntity<List<VelocityPointDto>> getVelocity(@PathVariable UUID projectId) {
        return ResponseEntity.ok(sprintReportService.getVelocity(projectId));
    }

    @GetMapping("/sprints/{sprintId}/reports/burndown")
    public ResponseEntity<BurndownResponse> getBurndown(@PathVariable UUID sprintId) {
        return ResponseEntity.ok(sprintReportService.getBurndown(sprintId));
    }
}
