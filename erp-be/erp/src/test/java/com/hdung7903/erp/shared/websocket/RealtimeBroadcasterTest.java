package com.hdung7903.erp.shared.websocket;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class RealtimeBroadcasterTest {

    @Mock ChatWebSocketHandler handler;
    @InjectMocks RealtimeBroadcaster broadcaster;

    @Test
    void issueChangedBroadcastsOnlyIds() {
        UUID project = UUID.randomUUID();
        UUID issue = UUID.randomUUID();

        broadcaster.issueChanged(project, issue, "STATUS");

        ArgumentCaptor<String> json = ArgumentCaptor.forClass(String.class);
        verify(handler).broadcastAll(json.capture());
        String payload = json.getValue();
        assertTrue(payload.contains("\"type\":\"ISSUE_CHANGED\""));
        assertTrue(payload.contains(project.toString()));
        assertTrue(payload.contains(issue.toString()));
        assertTrue(payload.contains("\"action\":\"STATUS\""));
    }

    @Test
    void sprintChangedUsesItsOwnType() {
        broadcaster.sprintChanged(UUID.randomUUID(), UUID.randomUUID(), "STARTED");
        ArgumentCaptor<String> json = ArgumentCaptor.forClass(String.class);
        verify(handler).broadcastAll(json.capture());
        assertTrue(json.getValue().contains("\"type\":\"SPRINT_CHANGED\""));
    }
}
