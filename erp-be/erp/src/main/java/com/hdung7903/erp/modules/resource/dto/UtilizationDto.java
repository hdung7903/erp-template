package com.hdung7903.erp.modules.resource.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class UtilizationDto {
    private List<LocalDate> weeks;
    private List<Row> rows;

    @Data
    @Builder
    public static class Row {
        private UUID userId;
        private String userName;
        private String department;
        private String level;
        private List<Cell> cells;
    }

    @Data
    @Builder
    public static class Cell {
        private LocalDate weekStart;
        /** Sum of allocation percentages overlapping the week. */
        private int allocatedPercent;
        /** Capacity after subtracting approved leave workdays (0..100). */
        private int capacityPercent;
        private boolean overbooked;
        private List<String> projects;
    }
}
