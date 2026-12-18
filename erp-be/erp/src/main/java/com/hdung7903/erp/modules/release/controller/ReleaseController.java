package com.hdung7903.erp.modules.release.controller;

import com.hdung7903.erp.modules.release.dto.CreateReleaseRequest;
import com.hdung7903.erp.modules.release.dto.ReleaseDto;
import com.hdung7903.erp.modules.release.service.ReleaseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class ReleaseController {

    private final ReleaseService releaseService;

    @GetMapping("/projects/{projectId}/releases")
    public List<ReleaseDto> list(@PathVariable UUID projectId) {
        return releaseService.list(projectId);
    }

    @PostMapping("/projects/{projectId}/releases")
    @PreAuthorize("hasAuthority('RELEASE_MANAGE')")
    public ResponseEntity<ReleaseDto> create(@PathVariable UUID projectId, @Valid @RequestBody CreateReleaseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(releaseService.create(projectId, request));
    }

    @PostMapping("/releases/{id}/issues")
    @PreAuthorize("hasAuthority('RELEASE_MANAGE')")
    public ReleaseDto addIssues(@PathVariable UUID id, @RequestBody List<UUID> issueIds) {
        return releaseService.addIssues(id, issueIds);
    }

    @DeleteMapping("/releases/{id}/issues/{issueId}")
    @PreAuthorize("hasAuthority('RELEASE_MANAGE')")
    public ReleaseDto removeIssue(@PathVariable UUID id, @PathVariable UUID issueId) {
        return releaseService.removeIssue(id, issueId);
    }

    @PostMapping("/releases/{id}/publish")
    @PreAuthorize("hasAuthority('RELEASE_MANAGE')")
    public ReleaseDto publish(@PathVariable UUID id) {
        return releaseService.publish(id);
    }

    @DeleteMapping("/releases/{id}")
    @PreAuthorize("hasAuthority('RELEASE_MANAGE')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        releaseService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping(value = "/releases/{id}/notes", produces = MediaType.TEXT_PLAIN_VALUE + ";charset=UTF-8")
    public String notes(@PathVariable UUID id) {
        return releaseService.releaseNotes(id);
    }
}
