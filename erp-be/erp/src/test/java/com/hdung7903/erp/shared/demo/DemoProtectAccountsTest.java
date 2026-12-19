package com.hdung7903.erp.shared.demo;

import static org.junit.jupiter.api.Assertions.assertThrows;

import com.hdung7903.erp.modules.hrm.service.EmployeeService;
import com.hdung7903.erp.modules.user.repository.PermissionRepository;
import com.hdung7903.erp.modules.user.repository.RoleRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import com.hdung7903.erp.modules.user.service.RolePermissionService;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {"app.demo.lockdown=true", "app.demo.enabled=true"})
class DemoProtectAccountsTest {

    @Autowired EmployeeService employeeService;
    @Autowired RolePermissionService rolePermissionService;
    @Autowired UserRepository userRepository;
    @Autowired RoleRepository roleRepository;
    @Autowired PermissionRepository permissionRepository;

    @Test
    void demoAccountStatusChangeIsRefused() {
        UUID hr = userRepository.findByEmail("hr@hdung7903.id.vn").orElseThrow().getId();
        assertThrows(DemoLockdown.LockedException.class, () -> employeeService.updateEmployeeStatus(hr, "INACTIVE"));
        assertThrows(DemoLockdown.LockedException.class, () -> employeeService.updateEmployeeStatus(hr, "ACTIVE"));
    }

    @Test
    void roleAndPermissionMutationsAreRefused() {
        UUID roleId = roleRepository.findAll().get(0).getId();
        UUID permId = permissionRepository.findAll().get(0).getId();
        assertThrows(DemoLockdown.LockedException.class, () -> rolePermissionService.deleteRole(roleId));
        assertThrows(DemoLockdown.LockedException.class, () -> rolePermissionService.deletePermission(permId));
        assertThrows(DemoLockdown.LockedException.class, () -> rolePermissionService.updateRolePermissionMatrix(Map.of("ADMIN", List.of())));
        assertThrows(DemoLockdown.LockedException.class, () -> rolePermissionService.updateRole(roleId, null));
        assertThrows(DemoLockdown.LockedException.class, () -> rolePermissionService.updatePermission(permId, null));
    }
}
