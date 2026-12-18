package com.hdung7903.erp.modules.report.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
@Builder
public class CumulativeFlowDto {
    private List<String> statuses;
    private List<Point> points;

    @Data
    @Builder
    public static class Point {
        private String date;
        /** Number of issues in each status at the end of that day. */
        private Map<String, Integer> counts;
    }
}
