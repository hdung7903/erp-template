package com.hdung7903.erp.modules.calendar.dto;
import lombok.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateEventRequest {
    private String title;
    private String description;
    private String location;
    private String eventType;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private UUID projectId;
    private List<UUID> participantIds;
}
