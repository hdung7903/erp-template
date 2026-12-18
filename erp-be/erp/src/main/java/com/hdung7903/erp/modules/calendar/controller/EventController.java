package com.hdung7903.erp.modules.calendar.controller;

import com.hdung7903.erp.modules.calendar.dto.CreateEventRequest;
import com.hdung7903.erp.modules.calendar.dto.EventDto;
import com.hdung7903.erp.modules.calendar.dto.RespondEventRequest;
import com.hdung7903.erp.modules.calendar.service.EventService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/calendar/events")
@RequiredArgsConstructor
public class EventController {

    private final EventService eventService;

    @PostMapping
    public ResponseEntity<EventDto> createEvent(
            @RequestBody CreateEventRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        EventDto created = eventService.createEvent(request, userDetails.getUser());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<List<EventDto>> getEvents(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end,
            @RequestParam(required = false) String location
    ) {
        List<EventDto> events = eventService.getEvents(start, end, location);
        return ResponseEntity.ok(events);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEvent(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        eventService.deleteEvent(id, userDetails.getUser());
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{id}/respond")
    public ResponseEntity<EventDto> respondToEvent(
            @PathVariable UUID id,
            @RequestBody RespondEventRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        EventDto updated = eventService.respondToEvent(id, request.getStatus(), userDetails.getUser());
        return ResponseEntity.ok(updated);
    }
}
