package com.hdung7903.erp.modules.hrm.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SubmitLeaveRequest {
    @NotBlank(message = "Loại nghỉ phép không được để trống")
    private String leaveType; // ANNUAL, SICK, UNPAID, MATERNITY

    @NotNull(message = "Thời gian bắt đầu không được để trống")
    private LocalDateTime startDate;

    @NotNull(message = "Thời gian kết thúc không được để trống")
    private LocalDateTime endDate;

    @NotBlank(message = "Lý do xin nghỉ không được để trống")
    private String reason;

    private UUID handoverPersonId;
}
