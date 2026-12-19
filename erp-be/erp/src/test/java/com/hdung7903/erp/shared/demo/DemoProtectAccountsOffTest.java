package com.hdung7903.erp.shared.demo;

import static org.assertj.core.api.Assertions.assertThat;

import com.hdung7903.erp.modules.hrm.service.EmployeeService;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = "app.demo.enabled=true")
class DemoProtectAccountsOffTest {

    @Autowired EmployeeService employeeService;
    @Autowired UserRepository userRepository;

    @Test
    void statusChangeAllowedWhenLockdownOff() {
        UUID hr = userRepository.findByEmail("hr@hdung7903.id.vn").orElseThrow().getId();
        assertThat(employeeService.updateEmployeeStatus(hr, "ACTIVE")).isNotNull();
    }
}
