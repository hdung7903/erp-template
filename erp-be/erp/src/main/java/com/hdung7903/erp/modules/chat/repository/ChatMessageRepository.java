package com.hdung7903.erp.modules.chat.repository;

import com.hdung7903.erp.modules.chat.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {
    List<ChatMessage> findByChannelIdOrderByCreatedAtAsc(UUID channelId);
}
