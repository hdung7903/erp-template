package com.hdung7903.erp.modules.hrm.dto;

import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TimekeepingDto {
    private UUID id;
    private UUID userId;
    private LocalDate workDate;
    private LocalDateTime checkIn;
    private LocalDateTime checkOut;
    private String ipAddress;
    private String gpsCoordinates;
    private String status; // NORMAL, LATE, ABSENT, LEAVE
}
