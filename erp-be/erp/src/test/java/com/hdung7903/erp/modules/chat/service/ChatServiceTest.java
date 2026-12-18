package com.hdung7903.erp.modules.chat.service;

import com.hdung7903.erp.modules.chat.dto.ChatChannelDto;
import com.hdung7903.erp.modules.chat.dto.ChatMessageDto;
import com.hdung7903.erp.modules.chat.entity.ChatChannel;
import com.hdung7903.erp.modules.chat.entity.ChatMessage;
import com.hdung7903.erp.modules.chat.entity.DirectMessage;
import com.hdung7903.erp.modules.chat.repository.ChatChannelMemberRepository;
import com.hdung7903.erp.modules.chat.repository.ChatChannelRepository;
import com.hdung7903.erp.modules.chat.repository.ChatMessageRepository;
import com.hdung7903.erp.modules.chat.repository.DirectMessageRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
public class ChatServiceTest {

    @Autowired
    private ChatService chatService;

    @Autowired
    private ChatChannelRepository chatChannelRepository;

    @Autowired
    private ChatChannelMemberRepository chatChannelMemberRepository;

    @Autowired
    private ChatMessageRepository chatMessageRepository;

    @Autowired
    private DirectMessageRepository directMessageRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Test
    public void testCreateProjectChannelAndAddMember() {
        User user = userRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("No users found"));

        Project project = Project.builder()
                .name("Chat Test Project")
                .projectKey("CHTST")
                .description("Test Description")
                .status("PLANNING")
                .createdAt(LocalDateTime.now())
                .build();
        Project savedProject = projectRepository.save(project);

        ChatChannel channel = chatService.createProjectChannel(savedProject);
        assertNotNull(channel.getId());
        assertEquals("proj-chtst", channel.getName());
        assertFalse(channel.getIsPrivate());

        chatService.addChannelMember(channel, user);
        assertTrue(chatChannelMemberRepository.existsByChannelIdAndUserId(channel.getId(), user.getId()));
    }

    @Test
    public void testGetChannelsAndChannelMessages() {
        User user = userRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("No users found"));

        ChatChannel channel = ChatChannel.builder()
                .name("test-general")
                .isPrivate(false)
                .createdAt(LocalDateTime.now())
                .build();
        ChatChannel savedChannel = chatChannelRepository.save(channel);

        chatService.addChannelMember(savedChannel, user);

        ChatMessage message = ChatMessage.builder()
                .channel(savedChannel)
                .sender(user)
                .content("Hello World")
                .messageType("TEXT")
                .createdAt(LocalDateTime.now())
                .build();
        chatMessageRepository.save(message);

        List<ChatChannelDto> channels = chatService.getChannels(user.getId());
        assertFalse(channels.isEmpty());
        assertTrue(channels.stream().anyMatch(c -> c.getName().equals("test-general")));

        List<ChatMessageDto> messages = chatService.getChannelMessages(savedChannel.getId(), user.getId());
        assertEquals(1, messages.size());
        assertEquals("Hello World", messages.get(0).getContent());
        assertEquals(user.getId(), messages.get(0).getSenderId());
    }

    @Test
    public void testDirectMessages() {
        List<User> users = userRepository.findAll();
        if (users.size() < 2) {
            return; // Skip test if not enough users
        }
        User sender = users.get(0);
        User recipient = users.get(1);

        DirectMessage dm = DirectMessage.builder()
                .sender(sender)
                .recipient(recipient)
                .content("Hi there")
                .messageType("TEXT")
                .createdAt(LocalDateTime.now())
                .build();
        directMessageRepository.save(dm);

        List<ChatMessageDto> chatHistory1 = chatService.getDirectMessages(sender.getId(), recipient.getId());
        assertFalse(chatHistory1.isEmpty());
        assertEquals("Hi there", chatHistory1.get(0).getContent());

        List<ChatMessageDto> chatHistory2 = chatService.getDirectMessages(recipient.getId(), sender.getId());
        assertFalse(chatHistory2.isEmpty());
        assertEquals("Hi there", chatHistory2.get(0).getContent());
    }
}
