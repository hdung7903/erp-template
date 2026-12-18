package com.hdung7903.erp.modules.resource.controller;

import com.hdung7903.erp.modules.resource.dto.AllocationDto;
import com.hdung7903.erp.modules.resource.dto.CreateAllocationRequest;
import com.hdung7903.erp.modules.resource.dto.UtilizationDto;
import com.hdung7903.erp.modules.resource.service.ResourceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/resources")
@RequiredArgsConstructor
public class ResourceController {

    private final ResourceService resourceService;

    @GetMapping("/allocations")
    @PreAuthorize("hasAuthority('RESOURCE_VIEW')")
    public List<AllocationDto> list(@RequestParam(required = false) UUID projectId) {
        return resourceService.list(projectId);
    }

    @PostMapping("/allocations")
    @PreAuthorize("hasAuthority('RESOURCE_MANAGE')")
    public ResponseEntity<AllocationDto> create(@Valid @RequestBody CreateAllocationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(resourceService.create(request));
    }

    @DeleteMapping("/allocations/{id}")
    @PreAuthorize("hasAuthority('RESOURCE_MANAGE')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        resourceService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/people")
    @PreAuthorize("hasAuthority('RESOURCE_VIEW')")
    public java.util.List<com.hdung7903.erp.modules.resource.dto.PersonDto> people(
            @RequestParam String skill,
            @RequestParam(required = false) String minLevel,
            @RequestParam(defaultValue = "4") int weeks) {
        return resourceService.findPeople(skill, minLevel, weeks);
    }

    @GetMapping("/utilization")
    @PreAuthorize("hasAuthority('RESOURCE_VIEW')")
    public UtilizationDto utilization(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(defaultValue = "8") int weeks) {
        return resourceService.utilization(from != null ? from : LocalDate.now(), weeks);
    }
}
