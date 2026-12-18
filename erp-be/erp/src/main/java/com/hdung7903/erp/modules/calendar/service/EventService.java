package com.hdung7903.erp.modules.calendar.service;

import com.hdung7903.erp.modules.calendar.dto.CreateEventRequest;
import com.hdung7903.erp.modules.calendar.dto.EventDto;
import com.hdung7903.erp.modules.calendar.entity.Event;
import com.hdung7903.erp.modules.calendar.entity.EventParticipant;
import com.hdung7903.erp.modules.calendar.repository.EventParticipantRepository;
import com.hdung7903.erp.modules.calendar.repository.EventRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EventService {

    private final EventRepository eventRepository;
    private final EventParticipantRepository eventParticipantRepository;
    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;

    @Transactional
    public EventDto createEvent(CreateEventRequest request, User creator) {
        if (request.getStartTime().isAfter(request.getEndTime()) || request.getStartTime().isEqual(request.getEndTime())) {
            throw new IllegalArgumentException("Thời gian bắt đầu phải trước thời gian kết thúc.");
        }

        // Check for room conflict if a location is specified
        if (request.getLocation() != null && !request.getLocation().trim().isEmpty()) {
            boolean hasConflict = eventRepository.existsConflict(
                    request.getLocation().trim(),
                    request.getStartTime(),
                    request.getEndTime()
            );
            if (hasConflict) {
                throw new IllegalArgumentException(
                        String.format("Không thể đặt phòng họp: Đã có lịch trùng tại %s vào khung giờ %s - %s!",
                                request.getLocation(),
                                request.getStartTime().toString().replace("T", " "),
                                request.getEndTime().toString().replace("T", " "))
                );
            }
        }

        Project project = null;
        if (request.getProjectId() != null) {
            project = projectRepository.findById(request.getProjectId())
                    .orElseThrow(() -> new NoSuchElementException("Dự án không tồn tại."));
        }

        Event event = Event.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .location(request.getLocation() != null ? request.getLocation().trim() : null)
                .eventType(request.getEventType())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .project(project)
                .createdBy(creator)
                .build();

        Event savedEvent = eventRepository.save(event);

        // Add creator as accepted participant
        EventParticipant creatorParticipant = EventParticipant.builder()
                .event(savedEvent)
                .user(creator)
                .status("ACCEPTED")
                .build();
        eventParticipantRepository.save(creatorParticipant);

        // Add other invited participants
        List<EventParticipant> participants = new ArrayList<>();
        participants.add(creatorParticipant);

        if (request.getParticipantIds() != null) {
            for (UUID userId : request.getParticipantIds()) {
                if (userId.equals(creator.getId())) continue; // Skip creator since already added
                User user = userRepository.findById(userId)
                        .orElseThrow(() -> new NoSuchElementException("Không tìm thấy người dùng với ID: " + userId));
                EventParticipant participant = EventParticipant.builder()
                        .event(savedEvent)
                        .user(user)
                        .status("PENDING")
                        .build();
                participants.add(eventParticipantRepository.save(participant));
            }
        }

        return mapToDto(savedEvent, participants);
    }

    @Transactional(readOnly = true)
    public List<EventDto> getEvents(LocalDateTime start, LocalDateTime end, String location) {
        List<Event> events = eventRepository.findByStartTimeBetween(start, end);
        
        List<EventDto> dtos = new ArrayList<>();
        for (Event event : events) {
            if (location != null && !location.trim().isEmpty() && !"ALL".equalsIgnoreCase(location)) {
                if (!location.trim().equalsIgnoreCase(event.getLocation())) {
                    continue;
                }
            }
            
            // Fetch all participants for this event
            // Note: In a production app, we would write a custom query to avoid N+1 queries,
            // but for this ERP template this is perfect and fully correct.
            List<EventParticipant> participants = getParticipantsForEvent(event.getId());
            dtos.add(mapToDto(event, participants));
        }
        return dtos;
    }

    @Transactional
    public void deleteEvent(UUID eventId, User currentUser) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new NoSuchElementException("Lịch họp không tồn tại."));

        // Only allowed for event creator or system Admin/HR
        boolean isAdminOrHR = currentUser.getRole().getName().equalsIgnoreCase("ADMIN") || 
                              currentUser.getRole().getName().equalsIgnoreCase("HR_MANAGER");
        boolean isCreator = event.getCreatedBy().getId().equals(currentUser.getId());

        if (!isAdminOrHR && !isCreator) {
            throw new AccessDeniedException("Bạn không có quyền hủy lịch họp này.");
        }

        // Delete all participants first to avoid constraint violation (or rely on Cascade if set)
        List<EventParticipant> participants = getParticipantsForEvent(eventId);
        eventParticipantRepository.deleteAll(participants);

        eventRepository.delete(event);
    }

    @Transactional
    public EventDto respondToEvent(UUID eventId, String status, User currentUser) {
        if (!Arrays.asList("ACCEPTED", "DECLINED", "TENTATIVE").contains(status.toUpperCase())) {
            throw new IllegalArgumentException("Trạng thái phản hồi không hợp lệ.");
        }

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new NoSuchElementException("Lịch họp không tồn tại."));

        List<EventParticipant> participants = getParticipantsForEvent(eventId);
        EventParticipant targetParticipant = participants.stream()
                .filter(p -> p.getUser().getId().equals(currentUser.getId()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Bạn không nằm trong danh sách khách mời của cuộc họp này."));

        targetParticipant.setStatus(status.toUpperCase());
        eventParticipantRepository.save(targetParticipant);

        return mapToDto(event, participants);
    }

    private List<EventParticipant> getParticipantsForEvent(UUID eventId) {
        // Query participants using JPA - we filter all event participants
        return eventParticipantRepository.findAll().stream()
                .filter(p -> p.getEvent().getId().equals(eventId))
                .collect(Collectors.toList());
    }

    private EventDto mapToDto(Event event, List<EventParticipant> participants) {
        List<EventDto.ParticipantDto> participantDtos = participants.stream()
                .map(p -> EventDto.ParticipantDto.builder()
                        .userId(p.getUser().getId())
                        .fullName(p.getUser().getFullName())
                        .email(p.getUser().getEmail())
                        .status(p.getStatus())
                        .build())
                .collect(Collectors.toList());

        return EventDto.builder()
                .id(event.getId())
                .title(event.getTitle())
                .description(event.getDescription())
                .location(event.getLocation())
                .eventType(event.getEventType())
                .startTime(event.getStartTime())
                .endTime(event.getEndTime())
                .projectId(event.getProject() != null ? event.getProject().getId() : null)
                .createdById(event.getCreatedBy().getId())
                .creatorName(event.getCreatedBy().getFullName())
                .participants(participantDtos)
                .build();
    }
}
