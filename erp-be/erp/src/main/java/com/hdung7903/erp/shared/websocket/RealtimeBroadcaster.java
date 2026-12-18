package com.hdung7903.erp.shared.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Pushes lightweight change notifications to every connected client. Payloads carry only ids
 * (never business data): clients re-fetch through the normal, permission-checked REST endpoints.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class RealtimeBroadcaster {

    private final ChatWebSocketHandler handler;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public void publish(String type, Map<String, ?> fields) {
        try {
            Map<String, Object> msg = new LinkedHashMap<>();
            msg.put("type", type);
            if (fields != null) fields.forEach((k, v) -> msg.put(k, v == null ? null : v.toString()));
            handler.broadcastAll(objectMapper.writeValueAsString(msg));
        } catch (Exception e) {
            log.warn("Realtime publish failed for {}: {}", type, e.getMessage());
        }
    }

    public void issueChanged(Object projectId, Object issueId, String action) {
        publish("ISSUE_CHANGED", Map.of("projectId", String.valueOf(projectId), "issueId", String.valueOf(issueId), "action", action));
    }

    public void sprintChanged(Object projectId, Object sprintId, String action) {
        publish("SPRINT_CHANGED", Map.of("projectId", String.valueOf(projectId), "sprintId", String.valueOf(sprintId), "action", action));
    }
}
