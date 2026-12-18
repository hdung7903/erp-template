package com.hdung7903.erp.modules.chat.repository;

import com.hdung7903.erp.modules.chat.entity.ChatChannelMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ChatChannelMemberRepository extends JpaRepository<ChatChannelMember, UUID> {
    List<ChatChannelMember> findByUserId(UUID userId);
    List<ChatChannelMember> findByChannelId(UUID channelId);
    boolean existsByChannelIdAndUserId(UUID channelId, UUID userId);

    @org.springframework.transaction.annotation.Transactional
    void deleteByChannelIdAndUserId(UUID channelId, UUID userId);
}
