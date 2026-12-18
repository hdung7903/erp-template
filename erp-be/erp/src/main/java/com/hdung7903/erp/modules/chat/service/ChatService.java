package com.hdung7903.erp.modules.chat.service;

import com.hdung7903.erp.modules.chat.dto.ChatChannelDto;
import com.hdung7903.erp.modules.chat.dto.ChatMessageDto;
import com.hdung7903.erp.modules.chat.entity.ChatChannel;
import com.hdung7903.erp.modules.chat.entity.ChatChannelMember;
import com.hdung7903.erp.modules.chat.entity.ChatMessage;
import com.hdung7903.erp.modules.chat.entity.DirectMessage;
import com.hdung7903.erp.modules.chat.repository.ChatChannelMemberRepository;
import com.hdung7903.erp.modules.chat.repository.ChatChannelRepository;
import com.hdung7903.erp.modules.chat.repository.ChatMessageRepository;
import com.hdung7903.erp.modules.chat.repository.DirectMessageRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatService {

    private final ChatChannelRepository chatChannelRepository;
    private final ChatChannelMemberRepository chatChannelMemberRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final DirectMessageRepository directMessageRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<ChatChannelDto> getChannels(UUID userId) {
        List<ChatChannelMember> memberships = chatChannelMemberRepository.findByUserId(userId);
        Set<UUID> memberChannelIds = memberships.stream()
                .map(m -> m.getChannel().getId())
                .collect(Collectors.toSet());

        List<ChatChannel> allChannels = chatChannelRepository.findAll();
        return allChannels.stream()
                .filter(c -> !c.getIsPrivate() || memberChannelIds.contains(c.getId()))
                .map(this::mapChannelToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> getChannelMessages(UUID channelId, UUID userId) {
        Optional<ChatChannel> channelOpt = chatChannelRepository.findById(channelId);
        if (channelOpt.isEmpty()) {
            throw new NoSuchElementException("Kênh chat không tồn tại.");
        }
        ChatChannel channel = channelOpt.get();
        if (channel.getIsPrivate() && !chatChannelMemberRepository.existsByChannelIdAndUserId(channelId, userId)) {
            throw new IllegalArgumentException("Bạn không có quyền truy cập kênh chat này.");
        }

        List<ChatMessage> messages = chatMessageRepository.findByChannelIdOrderByCreatedAtAsc(channelId);
        return messages.stream()
                .map(this::mapMessageToDto)
                .collect(Collectors.toList());
    }

    /** Active colleagues a user can start a direct message with (does not need HR permissions). */
    @Transactional(readOnly = true)
    public List<com.hdung7903.erp.modules.chat.dto.ChatMemberDto> getDirectory(UUID currentUserId) {
        return userRepository.findAll().stream()
                .filter(u -> "ACTIVE".equals(u.getStatus()) && !u.getId().equals(currentUserId))
                .map(u -> com.hdung7903.erp.modules.chat.dto.ChatMemberDto.builder()
                        .userId(u.getId()).fullName(u.getFullName())
                        .role(u.getRole() != null ? u.getRole().getName() : null).build())
                .sorted(java.util.Comparator.comparing(com.hdung7903.erp.modules.chat.dto.ChatMemberDto::getFullName))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<com.hdung7903.erp.modules.chat.dto.ChatMemberDto> getChannelMembers(UUID channelId, UUID userId) {
        ChatChannel channel = chatChannelRepository.findById(channelId)
                .orElseThrow(() -> new NoSuchElementException("Kênh chat không tồn tại."));
        if (channel.getIsPrivate() && !chatChannelMemberRepository.existsByChannelIdAndUserId(channelId, userId)) {
            throw new IllegalArgumentException("Bạn không có quyền truy cập kênh chat này.");
        }
        return chatChannelMemberRepository.findByChannelId(channelId).stream()
                .map(m -> com.hdung7903.erp.modules.chat.dto.ChatMemberDto.builder()
                        .userId(m.getUser().getId())
                        .fullName(m.getUser().getFullName())
                        .role(m.getUser().getRole() != null ? m.getUser().getRole().getName() : null)
                        .build())
                .sorted(java.util.Comparator.comparing(com.hdung7903.erp.modules.chat.dto.ChatMemberDto::getFullName))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> getDirectMessages(UUID userId, UUID targetUserId) {
        List<DirectMessage> dms = directMessageRepository.findChatHistory(userId, targetUserId);
        return dms.stream()
                .map(this::mapDmToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public ChatChannel createProjectChannel(Project project) {
        String channelName = "proj-" + project.getProjectKey().toLowerCase();
        Optional<ChatChannel> existing = chatChannelRepository.findByName(channelName);
        if (existing.isPresent()) {
            return existing.get();
        }

        ChatChannel channel = ChatChannel.builder()
                .name(channelName)
                .project(project)
                .isPrivate(false)
                .createdAt(LocalDateTime.now())
                .build();

        return chatChannelRepository.save(channel);
    }

    @Transactional
    public void addChannelMember(ChatChannel channel, User user) {
        if (chatChannelMemberRepository.existsByChannelIdAndUserId(channel.getId(), user.getId())) {
            return;
        }

        ChatChannelMember member = ChatChannelMember.builder()
                .channel(channel)
                .user(user)
                .joinedAt(LocalDateTime.now())
                .build();

        chatChannelMemberRepository.save(member);
    }

    /** Adds a user to the project's chat channel (creating the channel if missing). */
    @Transactional
    public void addProjectChannelMember(Project project, User user) {
        ChatChannel channel = chatChannelRepository.findByProjectId(project.getId())
                .orElseGet(() -> createProjectChannel(project));
        addChannelMember(channel, user);
    }

    /** Removes a user from the project's chat channel, if it exists. */
    @Transactional
    public void removeProjectChannelMember(UUID projectId, UUID userId) {
        chatChannelRepository.findByProjectId(projectId)
                .ifPresent(channel -> chatChannelMemberRepository.deleteByChannelIdAndUserId(channel.getId(), userId));
    }

    private ChatChannelDto mapChannelToDto(ChatChannel channel) {
        return ChatChannelDto.builder()
                .id(channel.getId())
                .name(channel.getName())
                .isPrivate(channel.getIsPrivate())
                .projectId(channel.getProject() != null ? channel.getProject().getId() : null)
                .projectKey(channel.getProject() != null ? channel.getProject().getProjectKey() : null)
                .build();
    }

    private ChatMessageDto mapMessageToDto(ChatMessage msg) {
        return ChatMessageDto.builder()
                .id(msg.getId())
                .channelId(msg.getChannel().getId())
                .content(msg.getContent())
                .messageType(msg.getMessageType())
                .fileUrl(msg.getFileUrl())
                .senderId(msg.getSender().getId())
                .senderName(msg.getSender().getFullName())
                .senderAvatar(msg.getSender().getAvatarUrl())
                .createdAt(msg.getCreatedAt())
                .build();
    }

    private ChatMessageDto mapDmToDto(DirectMessage dm) {
        return ChatMessageDto.builder()
                .id(dm.getId())
                .channelId(null)
                .content(dm.getContent())
                .messageType(dm.getMessageType())
                .fileUrl(dm.getFileUrl())
                .senderId(dm.getSender().getId())
                .senderName(dm.getSender().getFullName())
                .senderAvatar(dm.getSender().getAvatarUrl())
                .createdAt(dm.getCreatedAt())
                .build();
    }
}
