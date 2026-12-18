package com.hdung7903.erp.modules.ticket.repository;

import com.hdung7903.erp.modules.ticket.entity.Ticket;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, UUID> {
    @EntityGraph(attributePaths = {"creator", "assignee", "targetUser"})
    Page<Ticket> findByCreatorId(UUID creatorId, Pageable pageable);

    @EntityGraph(attributePaths = {"creator", "assignee", "targetUser"})
    Page<Ticket> findByCreatorIdOrCategory(UUID creatorId, String category, Pageable pageable);

    @EntityGraph(attributePaths = {"creator", "assignee", "targetUser"})
    Page<Ticket> findByStatus(String status, Pageable pageable);

    @EntityGraph(attributePaths = {"creator", "assignee", "targetUser"})
    Page<Ticket> findByCategory(String category, Pageable pageable);

    @EntityGraph(attributePaths = {"creator", "assignee", "targetUser"})
    Page<Ticket> findAll(Pageable pageable);
}
