package com.hdung7903.erp.modules.hrm.controller;

import com.hdung7903.erp.modules.hrm.dto.ContractDto;
import com.hdung7903.erp.modules.hrm.dto.CreateContractRequest;
import com.hdung7903.erp.modules.hrm.service.ContractService;
import com.hdung7903.erp.modules.hrm.service.ContractExpiryService;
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
@RequestMapping("/api/v1/hrm/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;
    private final ContractExpiryService contractExpiryService;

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

    /** Manually trigger the contract-expiry warning scan (also runs daily via scheduler). */
    @PostMapping("/run-expiry-check")
    @PreAuthorize("hasAuthority('HRM_VIEW')")
    public ResponseEntity<Map<String, Object>> runExpiryCheck() {
        int created = contractExpiryService.runExpiryCheck();
        return ResponseEntity.ok(Map.of(
                "message", "Đã quét hợp đồng sắp hết hạn.",
                "notificationsCreated", created
        ));
    }
}
