package com.hdung7903.erp.modules.setting.controller;

import com.hdung7903.erp.modules.setting.service.SystemConfigService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/settings")
@RequiredArgsConstructor
public class SystemConfigController {

    private final SystemConfigService systemConfigService;

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN_DASHBOARD')")
    public ResponseEntity<Map<String, String>> getAllConfigs() {
        Map<String, String> configs = systemConfigService.getAllConfigs();
        return ResponseEntity.ok(configs);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ADMIN_DASHBOARD')")
    public ResponseEntity<Void> updateConfigs(@RequestBody Map<String, String> configs) {
        systemConfigService.updateConfigs(configs);
        return ResponseEntity.ok().build();
    }
}
