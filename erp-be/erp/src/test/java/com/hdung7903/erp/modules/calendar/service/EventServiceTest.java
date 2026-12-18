package com.hdung7903.erp.modules.calendar.service;

import com.hdung7903.erp.modules.calendar.dto.CreateEventRequest;
import com.hdung7903.erp.modules.calendar.dto.EventDto;
import com.hdung7903.erp.modules.calendar.entity.Event;
import com.hdung7903.erp.modules.calendar.entity.EventParticipant;
import com.hdung7903.erp.modules.calendar.repository.EventParticipantRepository;
import com.hdung7903.erp.modules.calendar.repository.EventRepository;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.user.entity.Role;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EventServiceTest {

    @Mock
    private EventRepository eventRepository;

    @Mock
    private EventParticipantRepository eventParticipantRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ProjectRepository projectRepository;

    @InjectMocks
    private EventService eventService;

    private User creator;
    private User guest;
    private Role adminRole;
    private Role devRole;

    @BeforeEach
    void setUp() {
        adminRole = Role.builder().id(UUID.randomUUID()).name("ADMIN").build();
        devRole = Role.builder().id(UUID.randomUUID()).name("DEVELOPER").build();

        creator = User.builder()
                .id(UUID.randomUUID())
                .fullName("Nguyễn Văn Trưởng")
                .email("admin@hdung7903.id.vn")
                .role(adminRole)
                .build();

        guest = User.builder()
                .id(UUID.randomUUID())
                .fullName("Trần Văn Khách")
                .email("dev@hdung7903.id.vn")
                .role(devRole)
                .build();
    }

    @Test
    void createEvent_Success_NoConflict() {
        LocalDateTime start = LocalDateTime.now().plusDays(1);
        LocalDateTime end = start.plusHours(1);

        CreateEventRequest request = CreateEventRequest.builder()
                .title("Họp Sprint 6 Planning")
                .location("Phòng họp A")
                .eventType("PROJECT_MEETING")
                .startTime(start)
                .endTime(end)
                .participantIds(List.of(guest.getId()))
                .build();

        when(eventRepository.existsConflict("Phòng họp A", start, end)).thenReturn(false);
        when(userRepository.findById(guest.getId())).thenReturn(Optional.of(guest));
        
        Event savedEvent = Event.builder()
                .id(UUID.randomUUID())
                .title(request.getTitle())
                .location(request.getLocation())
                .eventType(request.getEventType())
                .startTime(start)
                .endTime(end)
                .createdBy(creator)
                .build();
        when(eventRepository.save(any(Event.class))).thenReturn(savedEvent);

        EventParticipant creatorParticipant = EventParticipant.builder()
                .id(UUID.randomUUID())
                .event(savedEvent)
                .user(creator)
                .status("ACCEPTED")
                .build();
        
        EventParticipant guestParticipant = EventParticipant.builder()
                .id(UUID.randomUUID())
                .event(savedEvent)
                .user(guest)
                .status("PENDING")
                .build();

        when(eventParticipantRepository.save(any(EventParticipant.class)))
                .thenReturn(creatorParticipant)
                .thenReturn(guestParticipant);

        // Act
        EventDto result = eventService.createEvent(request, creator);

        // Assert
        assertNotNull(result);
        assertEquals("Họp Sprint 6 Planning", result.getTitle());
        assertEquals("Phòng họp A", result.getLocation());
        assertEquals(creator.getFullName(), result.getCreatorName());
        
        verify(eventRepository).existsConflict("Phòng họp A", start, end);
        verify(eventRepository).save(any(Event.class));
    }

    @Test
    void createEvent_ThrowsException_OnConflict() {
        LocalDateTime start = LocalDateTime.now().plusDays(1);
        LocalDateTime end = start.plusHours(1);

        CreateEventRequest request = CreateEventRequest.builder()
                .title("Họp Retro")
                .location("Phòng họp B")
                .eventType("PROJECT_MEETING")
                .startTime(start)
                .endTime(end)
                .build();

        when(eventRepository.existsConflict("Phòng họp B", start, end)).thenReturn(true);

        // Act & Assert
        IllegalArgumentException exception = assertThrows(IllegalArgumentException.class, () -> {
            eventService.createEvent(request, creator);
        });

        assertTrue(exception.getMessage().contains("Không thể đặt phòng họp: Đã có lịch trùng"));
        verify(eventRepository, never()).save(any(Event.class));
    }

    @Test
    void deleteEvent_Success_ByCreator() {
        UUID eventId = UUID.randomUUID();
        Event event = Event.builder()
                .id(eventId)
                .title("Họp Retro")
                .createdBy(creator)
                .build();

        when(eventRepository.findById(eventId)).thenReturn(Optional.of(event));

        // Act
        assertDoesNotThrow(() -> eventService.deleteEvent(eventId, creator));

        verify(eventRepository).delete(event);
    }

    @Test
    void deleteEvent_ThrowsException_ByNonCreatorStaff() {
        UUID eventId = UUID.randomUUID();
        Event event = Event.builder()
                .id(eventId)
                .title("Họp Retro")
                .createdBy(creator)
                .build();

        when(eventRepository.findById(eventId)).thenReturn(Optional.of(event));

        // Act & Assert
        assertThrows(AccessDeniedException.class, () -> {
            eventService.deleteEvent(eventId, guest);
        });

        verify(eventRepository, never()).delete(any(Event.class));
    }
}
