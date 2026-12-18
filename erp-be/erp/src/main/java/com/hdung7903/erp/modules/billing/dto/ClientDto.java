package com.hdung7903.erp.modules.billing.dto;

import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class ClientDto {
    private UUID id;
    private String name;
    private String contactPerson;
    private String email;
    private String phone;
    private String taxCode;
    private String address;
    private int contractCount;
}
