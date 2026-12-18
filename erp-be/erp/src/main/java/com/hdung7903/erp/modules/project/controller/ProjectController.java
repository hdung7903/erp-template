package com.hdung7903.erp.modules.project.controller;

import com.hdung7903.erp.modules.project.dto.AddProjectMemberRequest;
import com.hdung7903.erp.modules.project.dto.CreateProjectRequest;
import com.hdung7903.erp.modules.project.dto.UpdateProjectRequest;
import com.hdung7903.erp.modules.project.dto.ProjectDto;
import com.hdung7903.erp.modules.project.service.ProjectService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/projects")
@RequiredArgsConstructor
public class ProjectController {

    private final ProjectService projectService;
    private final com.hdung7903.erp.modules.project.service.ProjectAccessService access;

    @PostMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('PROJECT_CREATE')")
    public ResponseEntity<ProjectDto> createProject(
            @RequestBody CreateProjectRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        ProjectDto created = projectService.createProject(request, userDetails.getUser());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<Page<ProjectDto>> getProjects(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Pageable pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 100), Sort.by("createdAt").descending());
        Page<ProjectDto> projects = projectService.getProjects(pageable, access.visibleProjectIds(userDetails));
        return ResponseEntity.ok(projects);
    }

    @GetMapping("/assignable-users")
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('PROJECT_EDIT')")
    public ResponseEntity<java.util.List<com.hdung7903.erp.modules.project.dto.ProjectMemberDto>> assignableUsers() {
        return ResponseEntity.ok(projectService.assignableUsers());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProjectDto> getProjectDetail(@PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        access.assertCanAccess(id, userDetails);
        ProjectDto project = projectService.getProjectDetail(id);
        return ResponseEntity.ok(project);
    }

    @GetMapping("/key/{key}")
    public ResponseEntity<ProjectDto> getProjectDetailByKey(@PathVariable String key,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        ProjectDto project = projectService.getProjectDetailByKey(key);
        access.assertCanAccess(project.getId(), userDetails);
        return ResponseEntity.ok(project);
    }

    @PutMapping("/{id}")
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('PROJECT_EDIT')")
    public ResponseEntity<ProjectDto> updateProject(@PathVariable UUID id,
            @jakarta.validation.Valid @RequestBody UpdateProjectRequest request) {
        return ResponseEntity.ok(projectService.updateProject(id, request));
    }

    @PostMapping("/{id}/members")
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('PROJECT_EDIT')")
    public ResponseEntity<ProjectDto> addMember(@PathVariable UUID id,
            @jakarta.validation.Valid @RequestBody AddProjectMemberRequest request) {
        return ResponseEntity.ok(projectService.addOrUpdateMember(id, request));
    }

    @DeleteMapping("/{id}/members/{userId}")
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('PROJECT_EDIT')")
    public ResponseEntity<ProjectDto> removeMember(@PathVariable UUID id, @PathVariable UUID userId) {
        return ResponseEntity.ok(projectService.removeMember(id, userId));
    }
}
