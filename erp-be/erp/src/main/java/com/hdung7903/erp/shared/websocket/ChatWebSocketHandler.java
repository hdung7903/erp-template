package com.hdung7903.erp.shared.websocket;

import com.hdung7903.erp.modules.chat.entity.ChatChannel;
import com.hdung7903.erp.modules.chat.entity.ChatChannelMember;
import com.hdung7903.erp.modules.chat.entity.ChatMessage;
import com.hdung7903.erp.modules.chat.entity.DirectMessage;
import com.hdung7903.erp.modules.chat.repository.ChatChannelMemberRepository;
import com.hdung7903.erp.modules.chat.repository.ChatChannelRepository;
import com.hdung7903.erp.modules.chat.repository.ChatMessageRepository;
import com.hdung7903.erp.modules.chat.repository.DirectMessageRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import com.hdung7903.erp.shared.security.JwtTokenProvider;
import tools.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

@Component
@RequiredArgsConstructor
@Slf4j
public class ChatWebSocketHandler extends TextWebSocketHandler {

    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ChatChannelRepository chatChannelRepository;
    private final ChatChannelMemberRepository chatChannelMemberRepository;
    private final DirectMessageRepository directMessageRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    // Map: userId -> Set of active WebSocket Sessions
    static final int MAX_CONTENT_LENGTH = 4000;
    static final int MAX_MESSAGES_PER_WINDOW = 30;
    static final long WINDOW_MS = 10_000L;
    private static final Map<UUID, long[]> rate = new ConcurrentHashMap<>();

    /** Fixed-window limiter for chat sends: at most 30 per 10 seconds per user. */
    static boolean allowSend(UUID userId) {
        long now = System.currentTimeMillis();
        long[] w = rate.compute(userId, (k, v) -> {
            if (v == null || now - v[0] > WINDOW_MS) return new long[]{now, 1};
            v[1]++;
            return v;
        });
        return w[1] <= MAX_MESSAGES_PER_WINDOW;
    }

    private static final Map<UUID, Set<WebSocketSession>> userSessions = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String query = session.getUri().getQuery();
        String token = getTokenFromQuery(query);

        if (token != null && jwtTokenProvider.validateAccessToken(token)) {
            String email = jwtTokenProvider.getUsernameFromJwtToken(token);
            Optional<User> userOpt = userRepository.findByEmail(email);
            if (userOpt.isPresent() && "ACTIVE".equals(userOpt.get().getStatus())) {
                User user = userOpt.get();
                UUID userId = user.getId();
                session.getAttributes().put("userId", userId);
                session.getAttributes().put("userEmail", user.getEmail());
                session.getAttributes().put("userName", user.getFullName());
                // ConcurrentHashMap-backed attributes reject null values (users without an avatar)
                if (user.getAvatarUrl() != null) session.getAttributes().put("userAvatar", user.getAvatarUrl());

                boolean firstSession = !userSessions.containsKey(userId);
                userSessions.computeIfAbsent(userId, k -> new CopyOnWriteArraySet<>()).add(session);
                if (firstSession) broadcastPresence(userId, true);
                log.info("WebSocket connection established for user: {} (session: {})", user.getEmail(), session.getId());
                return;
            }
        }
        
        log.warn("WebSocket connection rejected: invalid token or user not found (session: {})", session.getId());
        session.close(CloseStatus.BAD_DATA);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        UUID userId = (UUID) session.getAttributes().get("userId");
        if (userId != null) {
            Set<WebSocketSession> sessions = userSessions.get(userId);
            if (sessions != null) {
                sessions.remove(session);
                if (sessions.isEmpty()) {
                    broadcastPresence(userId, false);
                    userSessions.remove(userId);
                }
            }
            log.info("WebSocket connection closed for user ID: {} (session: {})", userId, session.getId());
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        UUID senderId = (UUID) session.getAttributes().get("userId");
        if (senderId == null) {
            session.close(CloseStatus.NOT_ACCEPTABLE);
            return;
        }

        if (message.getPayloadLength() > 16 * 1024 || !allowSend(senderId)) {
            log.warn("Dropped WebSocket message from user {}: too large or rate limited", senderId);
            return;
        }
        String payload = message.getPayload();
        String logType = "unknown";

        try {
            Map<String, Object> data = objectMapper.readValue(payload, Map.class);
            String type = (String) data.get("type");
            logType = type == null ? "unknown" : type.replaceAll("[^A-Za-z0-9_]", "_");
            log.debug("Received WebSocket message: type={} length={}", logType, payload.length());

            if ("SEND_CHANNEL_MSG".equals(type)) {
                String channelIdStr = (String) data.get("channelId");
                String content = (String) data.get("content");
                if (channelIdStr == null || content == null || content.trim().isEmpty()
                        || content.length() > MAX_CONTENT_LENGTH) return;

                UUID channelId = UUID.fromString(channelIdStr);
                if (!chatChannelMemberRepository.existsByChannelIdAndUserId(channelId, senderId)) {
                    log.warn("Rejected SEND_CHANNEL_MSG: user {} is not a member of channel {}", senderId, channelId);
                    return;
                }
                Optional<ChatChannel> channelOpt = chatChannelRepository.findById(channelId);
                Optional<User> senderOpt = userRepository.findById(senderId);

                if (channelOpt.isPresent() && senderOpt.isPresent()) {
                    ChatChannel channel = channelOpt.get();
                    User sender = senderOpt.get();

                    ChatMessage chatMsg = ChatMessage.builder()
                            .channel(channel)
                            .sender(sender)
                            .content(content.trim())
                            .messageType("TEXT")
                            .createdAt(LocalDateTime.now())
                            .build();

                    ChatMessage saved = chatMessageRepository.save(chatMsg);

                    // Broadcast to all channel members
                    List<ChatChannelMember> members = chatChannelMemberRepository.findByChannelId(channelId);
                    
                    Map<String, Object> response = new HashMap<>();
                    response.put("type", "CHANNEL_MSG");
                    response.put("id", saved.getId().toString());
                    response.put("channelId", channelId.toString());
                    response.put("content", saved.getContent());
                    response.put("senderId", sender.getId().toString());
                    response.put("senderName", sender.getFullName());
                    response.put("senderAvatar", sender.getAvatarUrl());
                    response.put("createdAt", saved.getCreatedAt().toString());

                    String json = objectMapper.writeValueAsString(response);
                    
                    for (ChatChannelMember member : members) {
                        sendToUser(member.getUser().getId(), json);
                    }
                }
            } else if ("SEND_DM_MSG".equals(type)) {
                String recipientIdStr = (String) data.get("recipientId");
                String content = (String) data.get("content");
                if (recipientIdStr == null || content == null || content.trim().isEmpty()
                        || content.length() > MAX_CONTENT_LENGTH) return;

                UUID recipientId = UUID.fromString(recipientIdStr);
                Optional<User> senderOpt = userRepository.findById(senderId);
                Optional<User> recipientOpt = userRepository.findById(recipientId);

                if (senderOpt.isPresent() && recipientOpt.isPresent()
                        && "ACTIVE".equals(senderOpt.get().getStatus()) && "ACTIVE".equals(recipientOpt.get().getStatus())) {
                    User sender = senderOpt.get();
                    User recipient = recipientOpt.get();

                    DirectMessage dmMsg = DirectMessage.builder()
                            .sender(sender)
                            .recipient(recipient)
                            .content(content.trim())
                            .messageType("TEXT")
                            .createdAt(LocalDateTime.now())
                            .build();

                    DirectMessage saved = directMessageRepository.save(dmMsg);

                    Map<String, Object> response = new HashMap<>();
                    response.put("type", "DM_MSG");
                    response.put("id", saved.getId().toString());
                    response.put("senderId", sender.getId().toString());
                    response.put("recipientId", recipient.getId().toString());
                    response.put("content", saved.getContent());
                    response.put("senderName", sender.getFullName());
                    response.put("senderAvatar", sender.getAvatarUrl());
                    response.put("createdAt", saved.getCreatedAt().toString());

                    String json = objectMapper.writeValueAsString(response);

                    // Send to sender sessions and recipient sessions
                    sendToUser(senderId, json);
                    sendToUser(recipientId, json);
                }
            }
        } catch (Exception e) {
            log.error("Error processing WebSocket text message (type={}, length={})", logType, payload.length(), e);
        }
    }

    public static Set<UUID> onlineUserIds() {
        return new HashSet<>(userSessions.keySet());
    }

    public void broadcastAll(String payload) {
        for (UUID id : userSessions.keySet()) sendToUser(id, payload);
    }

    private void broadcastPresence(UUID userId, boolean online) {
        broadcastAll("{\"type\":\"PRESENCE\",\"userId\":\"" + userId + "\",\"online\":" + online + "}");
    }

    public void sendToUser(UUID userId, String payload) {
        Set<WebSocketSession> sessions = userSessions.get(userId);
        if (sessions != null && !sessions.isEmpty()) {
            TextMessage message = new TextMessage(payload);
            for (WebSocketSession session : sessions) {
                if (session.isOpen()) {
                    try {
                        synchronized (session) {
                            session.sendMessage(message);
                        }
                    } catch (IOException e) {
                        log.error("Failed to send message to user {} (session: {})", userId, session.getId(), e);
                    }
                }
            }
        }
    }

    private String getTokenFromQuery(String query) {
        if (query == null) return null;
        for (String param : query.split("&")) {
            String[] keyValue = param.split("=");
            if (keyValue.length > 1 && "token".equals(keyValue[0])) {
                return keyValue[1];
            }
        }
        return null;
    }
}
