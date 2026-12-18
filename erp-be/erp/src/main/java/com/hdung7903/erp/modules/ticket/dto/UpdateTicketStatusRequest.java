package com.hdung7903.erp.modules.ticket.dto;

import lombok.*;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateTicketStatusRequest {
    private String status;
    private UUID assigneeId;
    private String comment;
}
