package com.hdung7903.erp.shared.websocket;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class ChatWebSocketHandlerRateLimitTest {
    @Test
    void dropsMessagesBeyondWindowLimit() {
        UUID u = UUID.randomUUID();
        for (int i = 0; i < ChatWebSocketHandler.MAX_MESSAGES_PER_WINDOW; i++) assertTrue(ChatWebSocketHandler.allowSend(u));
        assertFalse(ChatWebSocketHandler.allowSend(u));
        assertTrue(ChatWebSocketHandler.allowSend(UUID.randomUUID()));
    }
}
