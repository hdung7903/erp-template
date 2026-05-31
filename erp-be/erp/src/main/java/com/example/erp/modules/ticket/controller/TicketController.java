package com.example.erp.modules.ticket.controller;

import com.example.erp.modules.ticket.dto.*;
import com.example.erp.modules.ticket.service.TicketService;
import com.example.erp.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final TicketService ticketService;

    @PostMapping
    public ResponseEntity<TicketDto> createTicket(
            @RequestBody CreateTicketRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        TicketDto created = ticketService.createTicket(request, userDetails.getUser());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<Page<TicketDto>> getTickets(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<TicketDto> tickets = ticketService.getTickets(status, category, userDetails.getUser(), pageable);
        return ResponseEntity.ok(tickets);
    }

    @GetMapping("/{id}")
    public ResponseEntity<TicketDto> getTicketDetail(@PathVariable UUID id) {
        TicketDto ticket = ticketService.getTicketDetail(id);
        return ResponseEntity.ok(ticket);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<TicketDto> updateTicketStatus(
            @PathVariable UUID id,
            @RequestBody UpdateTicketStatusRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        TicketDto updated = ticketService.updateTicketStatus(id, request, userDetails.getUser());
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<TicketCommentDto> addComment(
            @PathVariable UUID id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        String content = body.get("content");
        TicketCommentDto comment = ticketService.addComment(id, content, userDetails.getUser());
        return ResponseEntity.ok(comment);
    }
}
