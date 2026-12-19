package com.hdung7903.erp.modules.worklog.controller;

import com.hdung7903.erp.modules.worklog.dto.CreateWorkLogRequest;
import com.hdung7903.erp.modules.worklog.dto.TimesheetDto;
import com.hdung7903.erp.modules.worklog.dto.WorkLogDto;
import com.hdung7903.erp.modules.worklog.service.WorkLogService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class WorkLogController {

    private static final String MANAGE_ALL = "WORKLOG_MANAGE_ALL";
    private static final String VIEW_ALL = "TIMESHEET_VIEW_ALL";

    private final WorkLogService workLogService;
    private final com.hdung7903.erp.modules.worklog.service.TimesheetExcelService excelService;
    private final com.hdung7903.erp.modules.project.service.ProjectAccessService access;

    @GetMapping("/issues/{issueId}/worklogs")
    public List<WorkLogDto> getIssueWorkLogs(@PathVariable UUID issueId,
                                             @AuthenticationPrincipal CustomUserDetails principal) {
        access.assertCanAccess(workLogService.projectIdOfIssue(issueId), principal);
        return workLogService.getIssueWorkLogs(issueId);
    }

    @PostMapping("/issues/{issueId}/worklogs")
    @PreAuthorize("hasAuthority('WORKLOG_LOG')")
    public ResponseEntity<WorkLogDto> logWork(@PathVariable UUID issueId,
                                              @Valid @RequestBody CreateWorkLogRequest request,
                                              @AuthenticationPrincipal CustomUserDetails principal) {
        access.assertCanAccess(workLogService.projectIdOfIssue(issueId), principal);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workLogService.logWork(issueId, request, principal.getUser()));
    }

    @DeleteMapping("/worklogs/{id}")
    public ResponseEntity<Void> deleteWorkLog(@PathVariable UUID id,
                                              @AuthenticationPrincipal CustomUserDetails principal) {
        access.assertCanAccess(workLogService.projectIdOfWorkLog(id), principal);
        workLogService.deleteWorkLog(id, principal.getUser(), hasAuthority(principal, MANAGE_ALL));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/timesheets/me")
    public TimesheetDto getMyTimesheet(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                       @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                       @AuthenticationPrincipal CustomUserDetails principal) {
        return workLogService.getMyTimesheet(principal.getUser(), from, to);
    }

    @GetMapping("/projects/{projectId}/timesheet")
    public TimesheetDto getProjectTimesheet(@PathVariable UUID projectId,
                                            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                            @AuthenticationPrincipal CustomUserDetails principal) {
        return workLogService.getProjectTimesheet(projectId, from, to, principal.getUser(),
                hasAuthority(principal, VIEW_ALL));
    }

    private static final String XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    @GetMapping(value = "/timesheets/me/export.xlsx", produces = XLSX)
    public ResponseEntity<byte[]> exportMyTimesheet(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                    @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                    @AuthenticationPrincipal CustomUserDetails principal) {
        byte[] file = excelService.export(workLogService.getMyTimesheet(principal.getUser(), from, to));
        return xlsx(file, "timesheet-" + from + "_" + to + ".xlsx");
    }

    @GetMapping(value = "/projects/{projectId}/timesheet/export.xlsx", produces = XLSX)
    public ResponseEntity<byte[]> exportProjectTimesheet(@PathVariable UUID projectId,
                                                         @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                         @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                         @AuthenticationPrincipal CustomUserDetails principal) {
        access.assertCanAccess(projectId, principal);
        byte[] file = excelService.export(workLogService.getProjectTimesheet(projectId, from, to, principal.getUser(),
                hasAuthority(principal, VIEW_ALL)));
        return xlsx(file, "timesheet-project-" + from + "_" + to + ".xlsx");
    }

    private static ResponseEntity<byte[]> xlsx(byte[] file, String name) {
        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                        org.springframework.http.ContentDisposition.attachment().filename(name).build().toString())
                .contentType(org.springframework.http.MediaType.parseMediaType(XLSX)).body(file);
    }

    private static boolean hasAuthority(CustomUserDetails principal, String authority) {
        return principal.getAuthorities().stream().anyMatch(a -> authority.equals(a.getAuthority()));
    }
}
