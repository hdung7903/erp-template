package com.hdung7903.erp.modules.hrm.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PunchTimeRequest {
    private String gpsCoordinates; // "latitude,longitude"
}
