package com.hdung7903.erp.modules.issue.controller;

import com.hdung7903.erp.modules.issue.dto.*;
import com.hdung7903.erp.modules.issue.service.IssueService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/issues")
@RequiredArgsConstructor
public class IssueController {

    private final IssueService issueService;
    private final com.hdung7903.erp.shared.websocket.RealtimeBroadcaster realtime;

    @PostMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('ISSUE_CREATE')")
    public ResponseEntity<IssueDto> createIssue(
            @RequestBody CreateIssueRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        IssueDto created = issueService.createIssue(request, userDetails.getUser());
        realtime.issueChanged(created.getProjectId(), created.getId(), "CREATED");
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/search")
    public ResponseEntity<Map<String, Object>> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) UUID projectId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) UUID assigneeId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(issueService.searchIssues(q, projectId, status, type, priority, assigneeId, page, size));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<List<IssueDto>> getIssuesByProject(
            @PathVariable UUID projectId,
            @RequestParam(required = false) UUID sprintId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String issueType
    ) {
        List<IssueDto> issues = issueService.getIssuesByProject(projectId, sprintId, status, issueType);
        return ResponseEntity.ok(issues);
    }

    @GetMapping("/project/key/{key}")
    public ResponseEntity<List<IssueDto>> getIssuesByProjectKey(@PathVariable String key) {
        List<IssueDto> issues = issueService.getIssuesByProjectKey(key);
        return ResponseEntity.ok(issues);
    }

    @GetMapping("/{id}")
    public ResponseEntity<IssueDto> getIssueDetail(@PathVariable UUID id) {
        IssueDto issue = issueService.getIssueDetail(id);
        return ResponseEntity.ok(issue);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<IssueDto> updateIssueStatus(
            @PathVariable UUID id,
            @RequestBody UpdateIssueStatusRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        IssueDto updated = issueService.updateIssueStatus(id, request, userDetails.getUser());
        realtime.issueChanged(updated.getProjectId(), updated.getId(), "STATUS");
        return ResponseEntity.ok(updated);
    }

    @PutMapping("/{id}")
    public ResponseEntity<IssueDto> updateIssue(
            @PathVariable UUID id,
            @jakarta.validation.Valid @RequestBody UpdateIssueRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        IssueDto updated = issueService.updateIssue(id, request, userDetails.getUser());
        realtime.issueChanged(updated.getProjectId(), updated.getId(), "UPDATED");
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteIssue(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        boolean canEditProject = userDetails.getAuthorities().stream()
                .anyMatch(a -> "PROJECT_EDIT".equals(a.getAuthority()));
        UUID projectId = issueService.getIssueDetail(id).getProjectId();
        issueService.deleteIssue(id, userDetails.getUser(), canEditProject);
        realtime.issueChanged(projectId, id, "DELETED");
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<IssueCommentDto> addComment(
            @PathVariable UUID id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        String content = body.get("content");
        IssueCommentDto comment = issueService.addComment(id, content, userDetails.getUser());
        return ResponseEntity.ok(comment);
    }
}
