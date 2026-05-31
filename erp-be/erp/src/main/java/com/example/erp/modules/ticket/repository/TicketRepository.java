package com.example.erp.modules.ticket.repository;

import com.example.erp.modules.ticket.entity.Ticket;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, UUID> {
    Page<Ticket> findByCreatorId(UUID creatorId, Pageable pageable);
    Page<Ticket> findByStatus(String status, Pageable pageable);
    Page<Ticket> findByCategory(String category, Pageable pageable);
}
