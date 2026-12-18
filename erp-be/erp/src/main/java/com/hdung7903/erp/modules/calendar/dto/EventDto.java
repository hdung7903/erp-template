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
public class EventDto {
    private UUID id;
    private String title;
    private String description;
    private String location;
    private String eventType;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private UUID projectId;
    private UUID createdById;
    private String creatorName;
    private List<ParticipantDto> participants;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ParticipantDto {
        private UUID userId;
        private String fullName;
        private String email;
        private String status;
    }
}
