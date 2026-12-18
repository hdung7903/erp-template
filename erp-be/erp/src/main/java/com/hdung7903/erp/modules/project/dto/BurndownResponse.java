package com.hdung7903.erp.modules.project.dto;

import lombok.*;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BurndownResponse {
    private String sprintName;
    private int totalPoints;
    private List<Point> points;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Point {
        private String date;      // yyyy-MM-dd
        private String label;     // short display label e.g. "06/06"
        private Double ideal;      // ideal remaining points
        private Double actual;     // actual remaining points (null for future dates)
    }
}
