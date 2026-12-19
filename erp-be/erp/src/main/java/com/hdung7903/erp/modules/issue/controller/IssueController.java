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
    private final com.hdung7903.erp.modules.project.service.ProjectAccessService access;
    private final com.hdung7903.erp.modules.issue.service.IssueAttachmentService attachments;

    @PostMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('ISSUE_CREATE')")
    public ResponseEntity<IssueDto> createIssue(
            @RequestBody CreateIssueRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        if (request.getProjectId() != null) access.assertCanAccess(request.getProjectId(), userDetails);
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
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        if (projectId != null) access.assertCanAccess(projectId, userDetails);
        return ResponseEntity.ok(issueService.searchIssues(q, projectId, status, type, priority, assigneeId,
                access.visibleProjectIds(userDetails), page, size));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<List<IssueDto>> getIssuesByProject(
            @PathVariable UUID projectId,
            @RequestParam(required = false) UUID sprintId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String issueType,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        access.assertCanAccess(projectId, userDetails);
        List<IssueDto> issues = issueService.getIssuesByProject(projectId, sprintId, status, issueType);
        return ResponseEntity.ok(issues);
    }

    @GetMapping("/project/key/{key}")
    public ResponseEntity<List<IssueDto>> getIssuesByProjectKey(@PathVariable String key,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        List<IssueDto> issues = issueService.getIssuesByProjectKey(key);
        if (!issues.isEmpty()) access.assertCanAccess(issues.get(0).getProjectId(), userDetails);
        return ResponseEntity.ok(issues);
    }

    @GetMapping("/{id}")
    public ResponseEntity<IssueDto> getIssueDetail(@PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        IssueDto issue = issueService.getIssueDetail(id);
        access.assertCanAccess(issue.getProjectId(), userDetails);
        return ResponseEntity.ok(issue);
    }

    @GetMapping("/{id}/subtasks")
    public ResponseEntity<List<IssueDto>> subtasks(@PathVariable UUID id,
                                                   @AuthenticationPrincipal CustomUserDetails userDetails) {
        access.assertCanAccess(issueService.projectIdOf(id), userDetails);
        return ResponseEntity.ok(issueService.getSubtasks(id));
    }

    /** Reorders the backlog: put this issue right before {@code beforeId}, or last when omitted. */
    @PutMapping("/{id}/rank")
    public ResponseEntity<IssueDto> rank(@PathVariable UUID id,
                                         @RequestBody(required = false) Map<String, UUID> body,
                                         @AuthenticationPrincipal CustomUserDetails userDetails) {
        UUID projectId = issueService.projectIdOf(id);
        access.assertCanAccess(projectId, userDetails);
        IssueDto dto = issueService.rankIssue(id, body == null ? null : body.get("beforeId"));
        realtime.issueChanged(projectId, id, "RANKED");
        return ResponseEntity.ok(dto);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<IssueDto> updateIssueStatus(
            @PathVariable UUID id,
            @RequestBody UpdateIssueStatusRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        access.assertCanAccess(issueService.projectIdOf(id), userDetails);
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
        access.assertCanAccess(issueService.projectIdOf(id), userDetails);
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
        UUID projectId = issueService.projectIdOf(id);
        access.assertCanAccess(projectId, userDetails);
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
        access.assertCanAccess(issueService.projectIdOf(id), userDetails);
        String content = body.get("content");
        IssueCommentDto comment = issueService.addComment(id, content, userDetails.getUser());
        return ResponseEntity.ok(comment);
    }

    @GetMapping("/{id}/attachments")
    public ResponseEntity<List<IssueAttachmentDto>> listAttachments(@PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        access.assertCanAccess(issueService.projectIdOf(id), userDetails);
        return ResponseEntity.ok(attachments.list(id));
    }

    @PostMapping(path = "/{id}/attachments", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<IssueAttachmentDto> uploadAttachment(@PathVariable UUID id,
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        UUID projectId = issueService.projectIdOf(id);
        access.assertCanAccess(projectId, userDetails);
        IssueAttachmentDto dto = attachments.upload(id, file, userDetails.getUser());
        realtime.issueChanged(projectId, id, "UPDATED");
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }

    @GetMapping("/attachments/{attachmentId}")
    public ResponseEntity<org.springframework.core.io.Resource> downloadAttachment(@PathVariable UUID attachmentId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        access.assertCanAccess(attachments.projectIdOf(attachmentId), userDetails);
        IssueAttachmentDto meta = attachments.get(attachmentId);
        return ResponseEntity.ok()
                .contentType(org.springframework.http.MediaType.APPLICATION_OCTET_STREAM)
                .header("X-Content-Type-Options", "nosniff")
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                        org.springframework.http.ContentDisposition.attachment()
                                .filename(meta.getFileName(), java.nio.charset.StandardCharsets.UTF_8).build().toString())
                .body(attachments.load(attachmentId));
    }

    @DeleteMapping("/attachments/{attachmentId}")
    public ResponseEntity<Void> deleteAttachment(@PathVariable UUID attachmentId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        access.assertCanAccess(attachments.projectIdOf(attachmentId), userDetails);
        boolean canEditProject = access.hasGlobalAccess(userDetails);
        attachments.delete(attachmentId, userDetails.getUser(), canEditProject);
        return ResponseEntity.noContent().build();
    }
}
