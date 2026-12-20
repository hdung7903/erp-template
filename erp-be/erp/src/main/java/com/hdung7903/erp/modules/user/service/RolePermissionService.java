package com.hdung7903.erp.modules.user.service;

import com.hdung7903.erp.modules.user.dto.*;
import com.hdung7903.erp.modules.user.entity.Permission;
import com.hdung7903.erp.modules.user.entity.Role;
import com.hdung7903.erp.modules.user.repository.PermissionRepository;
import com.hdung7903.erp.modules.user.repository.RoleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class RolePermissionService {

    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;

    @org.springframework.beans.factory.annotation.Value("${app.demo.lockdown:false}")
    private boolean demoLockdown;

    /** Demo lockdown: shared demo accounts hold these roles, so role/permission edits could lock visitors out. */
    private void guardDemo() {
        if (demoLockdown) {
            throw new com.hdung7903.erp.shared.demo.DemoLockdown.LockedException();
        }
    }

    // Core roles protected from deletion
    private static final Set<String> PROTECTED_ROLES = new HashSet<>(Arrays.asList(
            "ADMIN", "HR_MANAGER", "PROJECT_MANAGER", "DEVELOPER"
    ));

    // --- Role CRUD ---

    @Transactional(readOnly = true)
    public List<RoleDto> getAllRoles() {
        return roleRepository.findAll().stream()
                .map(this::mapToRoleDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public RoleDto createRole(CreateRoleRequest request) {
        guardDemo();
        String formattedName = request.getName().trim().toUpperCase().replace(" ", "_");
        if (roleRepository.findByName(formattedName).isPresent()) {
            throw new IllegalArgumentException("Vai trò " + formattedName + " đã tồn tại");
        }

        Role role = Role.builder()
                .name(formattedName)
                .description(request.getDescription())
                .createdAt(LocalDateTime.now())
                .permissions(new HashSet<>())
                .build();

        Role saved = roleRepository.save(role);
        return mapToRoleDto(saved);
    }

    @Transactional
    public RoleDto updateRole(UUID roleId, CreateRoleRequest request) {
        guardDemo();
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy vai trò với ID cung cấp"));

        String formattedName = request.getName().trim().toUpperCase().replace(" ", "_");

        // Safety: Do not rename core system roles to prevent breaking routing or authentication
        if (PROTECTED_ROLES.contains(role.getName()) && !role.getName().equals(formattedName)) {
            throw new IllegalArgumentException("Không thể đổi tên vai trò hệ thống cốt lõi: " + role.getName());
        }

        role.setName(formattedName);
        role.setDescription(request.getDescription());
        Role saved = roleRepository.save(role);
        return mapToRoleDto(saved);
    }

    @Transactional
    public void deleteRole(UUID roleId) {
        guardDemo();
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy vai trò với ID cung cấp"));

        // CRITICAL SAFETY RULE: ADMIN role can NEVER be deleted.
        if ("ADMIN".equalsIgnoreCase(role.getName())) {
            throw new IllegalArgumentException("Vai trò ADMIN là cốt lõi của hệ thống và không bao giờ được phép xóa!");
        }

        // Also protect other essential standard roles
        if (PROTECTED_ROLES.contains(role.getName())) {
            throw new IllegalArgumentException("Không thể xóa vai trò hệ thống cốt lõi: " + role.getName());
        }

        roleRepository.delete(role);
        log.info("Role {} deleted successfully.", role.getName());
    }

    // --- Permission CRUD ---

    @Transactional(readOnly = true)
    public List<PermissionDto> getAllPermissions() {
        return permissionRepository.findAll().stream()
                .map(this::mapToPermissionDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public PermissionDto createPermission(CreatePermissionRequest request) {
        guardDemo();
        String formattedCode = request.getCode().trim().toUpperCase().replace(" ", "_");
        if (permissionRepository.findByCode(formattedCode).isPresent()) {
            throw new IllegalArgumentException("Mã quyền hạn " + formattedCode + " đã tồn tại");
        }

        Permission permission = Permission.builder()
                .name(request.getName().trim())
                .code(formattedCode)
                .category(request.getCategory() != null ? request.getCategory().trim() : "Hệ thống")
                .description(request.getDescription())
                .createdAt(LocalDateTime.now())
                .build();

        Permission saved = permissionRepository.save(permission);
        return mapToPermissionDto(saved);
    }

    @Transactional
    public PermissionDto updatePermission(UUID permissionId, CreatePermissionRequest request) {
        guardDemo();
        Permission permission = permissionRepository.findById(permissionId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy quyền hạn với ID cung cấp"));

        String formattedCode = request.getCode().trim().toUpperCase().replace(" ", "_");

        permission.setName(request.getName().trim());
        permission.setCode(formattedCode);
        permission.setCategory(request.getCategory() != null ? request.getCategory().trim() : "Hệ thống");
        permission.setDescription(request.getDescription());

        Permission saved = permissionRepository.save(permission);
        return mapToPermissionDto(saved);
    }

    @Transactional
    public void deletePermission(UUID permissionId) {
        guardDemo();
        Permission permission = permissionRepository.findById(permissionId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy quyền hạn với ID cung cấp"));

        permissionRepository.delete(permission);
        log.info("Permission {} deleted successfully.", permission.getCode());
    }

    // --- Role-Permission Matrix ---

    @Transactional(readOnly = true)
    public Map<String, List<String>> getRolePermissionMatrix() {
        List<Role> roles = roleRepository.findAll();
        Map<String, List<String>> matrix = new HashMap<>();

        for (Role role : roles) {
            List<String> codes = role.getPermissions().stream()
                    .map(Permission::getCode)
                    .collect(Collectors.toList());
            matrix.put(role.getName(), codes);
        }

        return matrix;
    }

    @Transactional
    public void updateRolePermissionMatrix(Map<String, List<String>> matrix) {
        guardDemo();
        log.info("Updating role-permission matrix for {} roles.", matrix.size());

        for (Map.Entry<String, List<String>> entry : matrix.entrySet()) {
            String roleName = entry.getKey().trim().toUpperCase();
            List<String> permCodes = entry.getValue();

            Optional<Role> roleOpt = roleRepository.findByName(roleName);
            if (roleOpt.isEmpty()) {
                log.warn("Role {} not found, skipping matrix update for it.", roleName);
                continue;
            }

            Role role = roleOpt.get();

            // Fetch actual permissions matching these codes
            Set<Permission> targetPermissions = new HashSet<>();
            for (String code : permCodes) {
                permissionRepository.findByCode(code.trim().toUpperCase())
                        .ifPresent(targetPermissions::add);
            }

            role.setPermissions(targetPermissions);
            roleRepository.save(role);
        }
    }

    private RoleDto mapToRoleDto(Role role) {
        return RoleDto.builder()
                .id(role.getId())
                .name(role.getName())
                .description(role.getDescription())
                .createdAt(role.getCreatedAt())
                .build();
    }

    private PermissionDto mapToPermissionDto(Permission permission) {
        return PermissionDto.builder()
                .id(permission.getId())
                .name(permission.getName())
                .code(permission.getCode())
                .category(permission.getCategory())
                .description(permission.getDescription())
                .createdAt(permission.getCreatedAt())
                .build();
    }
}
