package com.example.erp.modules.hrm.controller;

import com.example.erp.modules.hrm.dto.ContractDto;
import com.example.erp.modules.hrm.dto.CreateContractRequest;
import com.example.erp.modules.hrm.service.ContractService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/hrm/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;

    @PostMapping
    @PreAuthorize("hasAuthority('HRM_WRITE')")
    public ResponseEntity<ContractDto> createContract(@Valid @RequestBody CreateContractRequest request) {
        ContractDto created = contractService.createContract(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    @PreAuthorize("hasAuthority('HRM_VIEW')")
    public ResponseEntity<List<ContractDto>> getContracts(@RequestParam(required = false) String status) {
        List<ContractDto> contracts = contractService.getContracts(status);
        return ResponseEntity.ok(contracts);
    }

    @GetMapping("/employee/{userId}")
    @PreAuthorize("hasAuthority('HRM_VIEW')")
    public ResponseEntity<List<ContractDto>> getContractsByUserId(@PathVariable UUID userId) {
        List<ContractDto> contracts = contractService.getContractsByUserId(userId);
        return ResponseEntity.ok(contracts);
    }
}
