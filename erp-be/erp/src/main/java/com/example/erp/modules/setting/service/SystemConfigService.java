package com.example.erp.modules.setting.service;

import com.example.erp.modules.setting.entity.SystemConfig;
import com.example.erp.modules.setting.repository.SystemConfigRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class SystemConfigService {

    private final SystemConfigRepository systemConfigRepository;

    @Transactional(readOnly = true)
    public Map<String, String> getAllConfigs() {
        List<SystemConfig> allConfigs = systemConfigRepository.findAll();
        Map<String, String> configMap = new HashMap<>();
        for (SystemConfig config : allConfigs) {
            configMap.put(config.getConfigKey(), config.getConfigValue());
        }
        return configMap;
    }

    @Transactional
    public void updateConfigs(Map<String, String> configs) {
        log.info("Batch updating system configurations, size: {}", configs.size());
        for (Map.Entry<String, String> entry : configs.entrySet()) {
            String key = entry.getKey().trim();
            String value = entry.getValue();

            Optional<SystemConfig> configOpt = systemConfigRepository.findByConfigKey(key);
            if (configOpt.isPresent()) {
                SystemConfig config = configOpt.get();
                config.setConfigValue(value);
                systemConfigRepository.save(config);
            } else {
                SystemConfig config = SystemConfig.builder()
                        .configKey(key)
                        .configValue(value)
                        .description("Cấu hình hệ thống động " + key)
                        .createdAt(LocalDateTime.now())
                        .build();
                systemConfigRepository.save(config);
            }
        }
    }
}
