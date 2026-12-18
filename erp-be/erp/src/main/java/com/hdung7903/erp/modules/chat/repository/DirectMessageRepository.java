package com.hdung7903.erp.modules.chat.repository;

import com.hdung7903.erp.modules.chat.entity.DirectMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface DirectMessageRepository extends JpaRepository<DirectMessage, UUID> {
    
    @Query("SELECT m FROM DirectMessage m WHERE (m.sender.id = :u1 AND m.recipient.id = :u2) OR (m.sender.id = :u2 AND m.recipient.id = :u1) ORDER BY m.createdAt ASC")
    List<DirectMessage> findChatHistory(@Param("u1") UUID u1, @Param("u2") UUID u2);
}
