package com.hdung7903.erp.modules.issue.controller;

import com.hdung7903.erp.modules.issue.dto.IssueRelationDto;
import com.hdung7903.erp.modules.issue.service.IssueRelationService;
import com.hdung7903.erp.modules.issue.service.IssueService;
import com.hdung7903.erp.modules.project.service.ProjectAccessService;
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
public class IssueRelationController {

    private final IssueRelationService relationService;
    private final IssueService issueService;
    private final ProjectAccessService access;

    @GetMapping("/{id}/relations")
    public ResponseEntity<List<IssueRelationDto>> list(@PathVariable UUID id,
                                                       @AuthenticationPrincipal CustomUserDetails user) {
        access.assertCanAccess(issueService.projectIdOf(id), user);
        return ResponseEntity.ok(relationService.list(id));
    }

    /** Body: {@code {"targetIssueId": "...", "type": "BLOCKS|BLOCKED_BY|RELATES"}} */
    @PostMapping("/{id}/relations")
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('ISSUE_CREATE')")
    public ResponseEntity<IssueRelationDto> add(@PathVariable UUID id, @RequestBody Map<String, String> body,
                                                @AuthenticationPrincipal CustomUserDetails user) {
        access.assertCanAccess(issueService.projectIdOf(id), user);
        String target = body.get("targetIssueId");
        if (target == null) throw new IllegalArgumentException("Thiếu issue đích.");
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(relationService.add(id, UUID.fromString(target), body.get("type")));
    }

    @DeleteMapping("/relations/{relationId}")
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('ISSUE_CREATE')")
    public ResponseEntity<Void> remove(@PathVariable UUID relationId, @AuthenticationPrincipal CustomUserDetails user) {
        access.assertCanAccess(relationService.projectIdOfRelation(relationId), user);
        relationService.remove(relationId);
        return ResponseEntity.noContent().build();
    }
}
