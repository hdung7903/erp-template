package com.hdung7903.erp.modules.calendar.repository;

import com.hdung7903.erp.modules.calendar.entity.EventParticipant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface EventParticipantRepository extends JpaRepository<EventParticipant, UUID> {
}
