package com.example.erp.modules.hrm.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PunchTimeRequest {
    private String gpsCoordinates; // "latitude,longitude"
}
