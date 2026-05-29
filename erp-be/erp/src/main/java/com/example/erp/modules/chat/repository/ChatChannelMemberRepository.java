package com.example.erp.modules.chat.repository;

import com.example.erp.modules.chat.entity.ChatChannelMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface ChatChannelMemberRepository extends JpaRepository<ChatChannelMember, UUID> {
}
