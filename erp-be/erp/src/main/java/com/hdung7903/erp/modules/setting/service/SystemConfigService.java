package com.hdung7903.erp.modules.setting.service;

import com.hdung7903.erp.modules.setting.entity.SystemConfig;
import com.hdung7903.erp.modules.setting.repository.SystemConfigRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalTime;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class SystemConfigService {

    private final SystemConfigRepository systemConfigRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @org.springframework.beans.factory.annotation.Value("${app.demo.lockdown:false}")
    private boolean demoLockdown;

    /** Default office shift used when no working_config is set (preserves legacy behavior). */
    public static final LocalTime DEFAULT_SHIFT_START = LocalTime.of(8, 30);
    public static final LocalTime DEFAULT_SHIFT_END = LocalTime.of(17, 30);
    public static final LocalTime DEFAULT_LUNCH_START = LocalTime.of(12, 0);
    public static final LocalTime DEFAULT_LUNCH_END = LocalTime.of(13, 0);

    @Transactional(readOnly = true)
    public Map<String, String> getAllConfigs() {
        List<SystemConfig> allConfigs = systemConfigRepository.findAll();
        Map<String, String> configMap = new HashMap<>();
        for (SystemConfig config : allConfigs) {
            configMap.put(config.getConfigKey(), config.getConfigValue());
        }
        return configMap;
    }

    /**
     * Returns the value of a single config key, or null if it is not set.
     */
    @Transactional(readOnly = true)
    public String getConfigValue(String key) {
        return systemConfigRepository.findByConfigKey(key)
                .map(SystemConfig::getConfigValue)
                .orElse(null);
    }

    /** Parsed working-hours configuration with safe defaults. */
    @Getter
    public static class WorkingHoursConfig {
        private final LocalTime startHour;
        private final LocalTime endHour;
        private final LocalTime lunchStart;
        private final LocalTime lunchEnd;

        public WorkingHoursConfig(LocalTime startHour, LocalTime endHour, LocalTime lunchStart, LocalTime lunchEnd) {
            this.startHour = startHour;
            this.endHour = endHour;
            this.lunchStart = lunchStart;
            this.lunchEnd = lunchEnd;
        }
    }

    private LocalTime parseTime(String value, LocalTime fallback) {
        if (value == null || value.isBlank()) return fallback;
        try {
            return LocalTime.parse(value.trim(), DateTimeFormatter.ofPattern("HH:mm"));
        } catch (Exception e) {
            try {
                return LocalTime.parse(value.trim());
            } catch (Exception ex) {
                return fallback;
            }
        }
    }

    /**
     * Reads the `working_config` JSON ({startHour,endHour,lunchStart,lunchEnd}) and returns
     * a parsed config. Falls back to legacy defaults (08:30-17:30, lunch 12:00-13:00).
     */
    @Transactional(readOnly = true)
    public WorkingHoursConfig getWorkingHours() {
        String raw = getConfigValue("working_config");
        if (raw == null || raw.isBlank()) {
            return new WorkingHoursConfig(DEFAULT_SHIFT_START, DEFAULT_SHIFT_END, DEFAULT_LUNCH_START, DEFAULT_LUNCH_END);
        }
        try {
            JsonNode node = objectMapper.readTree(raw);
            return new WorkingHoursConfig(
                    parseTime(node.path("startHour").asText(null), DEFAULT_SHIFT_START),
                    parseTime(node.path("endHour").asText(null), DEFAULT_SHIFT_END),
                    parseTime(node.path("lunchStart").asText(null), DEFAULT_LUNCH_START),
                    parseTime(node.path("lunchEnd").asText(null), DEFAULT_LUNCH_END)
            );
        } catch (Exception e) {
            log.warn("Invalid working_config JSON, using defaults: {}", e.getMessage());
            return new WorkingHoursConfig(DEFAULT_SHIFT_START, DEFAULT_SHIFT_END, DEFAULT_LUNCH_START, DEFAULT_LUNCH_END);
        }
    }

    /**
     * Returns the configured allowed IP whitelist from `allowed_ip` (comma-separated),
     * or an empty list when not configured.
     */
    @Transactional(readOnly = true)
    public List<String> getAllowedIps() {
        String raw = getConfigValue("allowed_ip");
        List<String> result = new ArrayList<>();
        if (raw == null || raw.isBlank()) return result;
        for (String ip : raw.split(",")) {
            String trimmed = ip.trim();
            if (!trimmed.isEmpty()) result.add(trimmed);
        }
        return result;
    }

    /**
     * Returns the configured session timeout in minutes, or null when not set / invalid.
     */
    @Transactional(readOnly = true)
    public Long getSessionTimeoutMinutes() {
        String raw = getConfigValue("session_timeout");
        if (raw == null || raw.isBlank()) return null;
        try {
            long minutes = Long.parseLong(raw.trim());
            return minutes > 0 ? minutes : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    @Transactional
    public void updateConfigs(Map<String, String> configs) {
        if (demoLockdown) {
            throw new com.hdung7903.erp.shared.demo.DemoLockdown.LockedException();
        }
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
