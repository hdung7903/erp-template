package com.hdung7903.erp.modules.user.controller;

import com.hdung7903.erp.modules.user.dto.*;
import com.hdung7903.erp.modules.user.service.RolePermissionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/hrm")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN') or hasAuthority('ADMIN_DASHBOARD')")
public class RolePermissionController {

    private final RolePermissionService rolePermissionService;

    // --- Role Endpoints ---

    @GetMapping("/roles")
    public ResponseEntity<List<RoleDto>> getAllRoles() {
        return ResponseEntity.ok(rolePermissionService.getAllRoles());
    }

    @PostMapping("/roles")
    public ResponseEntity<RoleDto> createRole(@Valid @RequestBody CreateRoleRequest request) {
        RoleDto created = rolePermissionService.createRole(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/roles/{id}")
    public ResponseEntity<RoleDto> updateRole(@PathVariable UUID id, @Valid @RequestBody CreateRoleRequest request) {
        RoleDto updated = rolePermissionService.updateRole(id, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/roles/{id}")
    public ResponseEntity<Void> deleteRole(@PathVariable UUID id) {
        rolePermissionService.deleteRole(id);
        return ResponseEntity.ok().build();
    }

    // --- Permission Endpoints ---

    @GetMapping("/permissions")
    public ResponseEntity<List<PermissionDto>> getAllPermissions() {
        return ResponseEntity.ok(rolePermissionService.getAllPermissions());
    }

    @PostMapping("/permissions")
    public ResponseEntity<PermissionDto> createPermission(@Valid @RequestBody CreatePermissionRequest request) {
        PermissionDto created = rolePermissionService.createPermission(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/permissions/{id}")
    public ResponseEntity<PermissionDto> updatePermission(@PathVariable UUID id, @Valid @RequestBody CreatePermissionRequest request) {
        PermissionDto updated = rolePermissionService.updatePermission(id, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/permissions/{id}")
    public ResponseEntity<Void> deletePermission(@PathVariable UUID id) {
        rolePermissionService.deletePermission(id);
        return ResponseEntity.ok().build();
    }

    // --- Matrix Endpoints ---

    @GetMapping("/roles/matrix")
    public ResponseEntity<Map<String, List<String>>> getRolePermissionMatrix() {
        return ResponseEntity.ok(rolePermissionService.getRolePermissionMatrix());
    }

    @PostMapping("/roles/matrix")
    public ResponseEntity<Void> updateRolePermissionMatrix(@RequestBody Map<String, List<String>> matrix) {
        rolePermissionService.updateRolePermissionMatrix(matrix);
        return ResponseEntity.ok().build();
    }
}
