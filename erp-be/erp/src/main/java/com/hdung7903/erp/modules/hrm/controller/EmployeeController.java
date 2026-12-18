package com.hdung7903.erp.modules.hrm.controller;

import com.hdung7903.erp.modules.hrm.dto.EmployeeDto;
import com.hdung7903.erp.modules.hrm.dto.OnboardEmployeeRequest;
import com.hdung7903.erp.modules.hrm.service.EmployeeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/hrm/employees")
@RequiredArgsConstructor
public class EmployeeController {

    private final EmployeeService employeeService;

    @GetMapping
    @PreAuthorize("hasAuthority('HRM_VIEW')")
    public ResponseEntity<Page<EmployeeDto>> getEmployees(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UUID departmentId,
            @RequestParam(required = false) UUID levelId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("joinDate").descending());
        Page<EmployeeDto> employees = employeeService.getEmployees(search, departmentId, levelId, pageable);
        return ResponseEntity.ok(employees);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('HRM_WRITE')")
    public ResponseEntity<EmployeeDto> onboardEmployee(@Valid @RequestBody OnboardEmployeeRequest request) {
        EmployeeDto onboarded = employeeService.onboardEmployee(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(onboarded);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAuthority('HRM_WRITE')")
    public ResponseEntity<EmployeeDto> updateEmployeeStatus(
            @PathVariable UUID id,
            @RequestParam String status
    ) {
        EmployeeDto updated = employeeService.updateEmployeeStatus(id, status);
        return ResponseEntity.ok(updated);
    }
}
