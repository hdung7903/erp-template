package com.hdung7903.erp.modules.issue.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Partial update of an issue. Null fields are left unchanged.
 * Use {@code clearSprint}/{@code clearAssignee} to move to backlog / unassign.
 */
@Data
public class UpdateIssueRequest {
    @Size(min = 1, max = 255, message = "Tiêu đề phải từ 1 đến 255 ký tự")
    private String title;
    private String description;
    @Pattern(regexp = "EPIC|STORY|TASK|BUG", flags = Pattern.Flag.CASE_INSENSITIVE, message = "Loại công việc không hợp lệ")
    private String issueType;
    @Pattern(regexp = "LOW|MEDIUM|HIGH|CRITICAL", flags = Pattern.Flag.CASE_INSENSITIVE, message = "Độ ưu tiên không hợp lệ")
    private String priority;
    @Min(value = 0, message = "Story point không được âm")
    @Max(value = 100, message = "Story point tối đa 100")
    private Integer storyPoints;
    private LocalDate dueDate;
    @DecimalMin(value = "0", message = "Số giờ ước lượng không được âm")
    private BigDecimal estimatedHours;
    private UUID assigneeId;
    private Boolean clearAssignee;
    private UUID sprintId;
    private Boolean clearSprint;
    private UUID epicId;
    private Boolean clearEpic;
}
