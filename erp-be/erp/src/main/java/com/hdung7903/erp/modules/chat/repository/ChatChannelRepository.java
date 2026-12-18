package com.hdung7903.erp.modules.chat.repository;

import com.hdung7903.erp.modules.chat.entity.ChatChannel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface ChatChannelRepository extends JpaRepository<ChatChannel, UUID> {
    Optional<ChatChannel> findByName(String name);
    Optional<ChatChannel> findByProjectId(UUID projectId);
}
