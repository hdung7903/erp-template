package com.hdung7903.erp.shared.websocket;

import com.hdung7903.erp.modules.chat.entity.ChatChannel;
import com.hdung7903.erp.modules.chat.entity.ChatMessage;
import com.hdung7903.erp.modules.chat.repository.ChatChannelMemberRepository;
import com.hdung7903.erp.modules.chat.repository.ChatChannelRepository;
import com.hdung7903.erp.modules.chat.repository.ChatMessageRepository;
import com.hdung7903.erp.modules.chat.repository.DirectMessageRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import com.hdung7903.erp.shared.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ChatWebSocketHandlerTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final ChatMessageRepository messageRepository = mock(ChatMessageRepository.class);
    private final ChatChannelRepository channelRepository = mock(ChatChannelRepository.class);
    private final ChatChannelMemberRepository memberRepository = mock(ChatChannelMemberRepository.class);
    private final ChatWebSocketHandler handler = new ChatWebSocketHandler(
            mock(JwtTokenProvider.class), userRepository, messageRepository, channelRepository,
            memberRepository, mock(DirectMessageRepository.class));

    private WebSocketSession sessionFor(UUID userId) {
        WebSocketSession session = mock(WebSocketSession.class);
        Map<String, Object> attrs = new HashMap<>();
        attrs.put("userId", userId);
        when(session.getAttributes()).thenReturn(attrs);
        return session;
    }

    private TextMessage msg(UUID channelId) {
        return new TextMessage("{\"type\":\"SEND_CHANNEL_MSG\",\"channelId\":\"" + channelId + "\",\"content\":\"hi\"}");
    }

    @Test
    void nonMemberCannotPostToChannel() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID channelId = UUID.randomUUID();
        when(memberRepository.existsByChannelIdAndUserId(channelId, userId)).thenReturn(false);

        handler.handleTextMessage(sessionFor(userId), msg(channelId));

        verify(messageRepository, never()).save(any());
    }

    @Test
    void memberCanPostToChannel() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID channelId = UUID.randomUUID();
        when(memberRepository.existsByChannelIdAndUserId(channelId, userId)).thenReturn(true);
        when(channelRepository.findById(channelId)).thenReturn(Optional.of(new ChatChannel()));
        when(userRepository.findById(userId)).thenReturn(Optional.of(new User()));
        when(memberRepository.findByChannelId(channelId)).thenReturn(List.of());
        ChatMessage saved = new ChatMessage();
        saved.setId(UUID.randomUUID());
        saved.setContent("hi");
        saved.setCreatedAt(java.time.LocalDateTime.now());
        when(messageRepository.save(any())).thenReturn(saved);
        User sender = userRepository.findById(userId).get();
        sender.setId(userId);

        handler.handleTextMessage(sessionFor(userId), msg(channelId));

        verify(messageRepository).save(any());
    }
}
