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
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<ProjectDto> projects = projectService.getProjects(pageable);
        return ResponseEntity.ok(projects);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProjectDto> getProjectDetail(@PathVariable UUID id) {
        ProjectDto project = projectService.getProjectDetail(id);
        return ResponseEntity.ok(project);
    }

    @GetMapping("/key/{key}")
    public ResponseEntity<ProjectDto> getProjectDetailByKey(@PathVariable String key) {
        ProjectDto project = projectService.getProjectDetailByKey(key);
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
