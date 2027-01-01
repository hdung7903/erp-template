package com.hdung7903.erp.modules.epic.controller;

import com.hdung7903.erp.modules.epic.dto.CreateEpicRequest;
import com.hdung7903.erp.modules.epic.dto.EpicDto;
import com.hdung7903.erp.modules.epic.dto.UpdateEpicRequest;
import com.hdung7903.erp.modules.epic.service.EpicService;
import com.hdung7903.erp.modules.project.service.ProjectAccessService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import com.hdung7903.erp.shared.websocket.RealtimeBroadcaster;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class EpicController {
    private static final int MAX_ASSIGN_BATCH = 200;


    private final EpicService epicService;
    private final ProjectAccessService access;
    private final RealtimeBroadcaster realtime;

    @GetMapping("/projects/{projectId}/epics")
    public List<EpicDto> list(@PathVariable UUID projectId, @AuthenticationPrincipal CustomUserDetails user) {
        access.assertCanAccess(projectId, user);
        return epicService.list(projectId);
    }

    @PostMapping("/projects/{projectId}/epics")
    @PreAuthorize("hasAuthority('EPIC_MANAGE')")
    public ResponseEntity<EpicDto> create(@PathVariable UUID projectId, @Valid @RequestBody CreateEpicRequest request,
                                          @AuthenticationPrincipal CustomUserDetails user) {
        access.assertCanAccess(projectId, user);
        EpicDto created = epicService.create(projectId, request, user.getUser());
        realtime.issueChanged(projectId, created.getId(), "EPIC_CREATED");
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/epics/{id}")
    public EpicDto get(@PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails user) {
        access.assertCanAccess(epicService.projectIdOf(id), user);
        return epicService.get(id);
    }

    @PutMapping("/epics/{id}")
    @PreAuthorize("hasAuthority('EPIC_MANAGE')")
    public EpicDto update(@PathVariable UUID id, @Valid @RequestBody UpdateEpicRequest request,
                          @AuthenticationPrincipal CustomUserDetails user) {
        UUID projectId = epicService.projectIdOf(id);
        access.assertCanAccess(projectId, user);
        EpicDto updated = epicService.update(id, request, user.getUser());
        realtime.issueChanged(projectId, id, "EPIC_UPDATED");
        return updated;
    }

    @DeleteMapping("/epics/{id}")
    @PreAuthorize("hasAuthority('EPIC_MANAGE')")
    public ResponseEntity<Void> delete(@PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails user) {
        UUID projectId = epicService.projectIdOf(id);
        access.assertCanAccess(projectId, user);
        epicService.delete(id, user.getUser());
        realtime.issueChanged(projectId, id, "EPIC_DELETED");
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/epics/{id}/issues")
    @PreAuthorize("hasAuthority('EPIC_MANAGE')")
    public EpicDto assignIssues(@PathVariable UUID id, @RequestBody List<UUID> issueIds,
                                @AuthenticationPrincipal CustomUserDetails user) {
        if (issueIds == null || issueIds.size() > MAX_ASSIGN_BATCH) {
            throw new IllegalArgumentException("Mỗi lần chỉ gán tối đa " + MAX_ASSIGN_BATCH + " issue.");
        }
        UUID projectId = epicService.projectIdOf(id);
        access.assertCanAccess(projectId, user);
        EpicDto dto = epicService.assignIssues(id, issueIds, user.getUser());
        realtime.issueChanged(projectId, id, "EPIC_UPDATED");
        return dto;
    }

    @DeleteMapping("/epics/{id}/issues/{issueId}")
    @PreAuthorize("hasAuthority('EPIC_MANAGE')")
    public EpicDto unassignIssue(@PathVariable UUID id, @PathVariable UUID issueId,
                                 @AuthenticationPrincipal CustomUserDetails user) {
        UUID projectId = epicService.projectIdOf(id);
        access.assertCanAccess(projectId, user);
        EpicDto dto = epicService.unassignIssue(id, issueId, user.getUser());
        realtime.issueChanged(projectId, id, "EPIC_UPDATED");
        return dto;
    }
}
