package com.hdung7903.erp.modules.chat.controller;

import com.hdung7903.erp.modules.chat.dto.ChatChannelDto;
import com.hdung7903.erp.modules.chat.dto.ChatMessageDto;
import com.hdung7903.erp.modules.chat.service.ChatService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @GetMapping("/channels")
    public ResponseEntity<List<ChatChannelDto>> getChannels(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        List<ChatChannelDto> channels = chatService.getChannels(userDetails.getUser().getId());
        return ResponseEntity.ok(channels);
    }

    @GetMapping("/channels/{id}/messages")
    public ResponseEntity<List<ChatMessageDto>> getChannelMessages(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        List<ChatMessageDto> messages = chatService.getChannelMessages(id, userDetails.getUser().getId());
        return ResponseEntity.ok(messages);
    }

    /** Ids of users with at least one open WebSocket session. */
    @GetMapping("/presence")
    public ResponseEntity<java.util.Set<UUID>> presence() {
        return ResponseEntity.ok(com.hdung7903.erp.shared.websocket.ChatWebSocketHandler.onlineUserIds());
    }

    @GetMapping("/directory")
    public ResponseEntity<List<com.hdung7903.erp.modules.chat.dto.ChatMemberDto>> directory(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(chatService.getDirectory(userDetails.getUser().getId()));
    }

    @GetMapping("/channels/{id}/members")
    public ResponseEntity<List<com.hdung7903.erp.modules.chat.dto.ChatMemberDto>> getChannelMembers(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(chatService.getChannelMembers(id, userDetails.getUser().getId()));
    }

    @GetMapping("/dms/{targetUserId}/messages")
    public ResponseEntity<List<ChatMessageDto>> getDirectMessages(
            @PathVariable UUID targetUserId,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        List<ChatMessageDto> messages = chatService.getDirectMessages(userDetails.getUser().getId(), targetUserId);
        return ResponseEntity.ok(messages);
    }
}
