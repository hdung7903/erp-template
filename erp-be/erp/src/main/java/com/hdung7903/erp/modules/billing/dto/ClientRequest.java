package com.hdung7903.erp.modules.billing.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ClientRequest {
    @NotBlank @Size(max = 150) private String name;
    @Size(max = 100) private String contactPerson;
    @Email @Size(max = 100) private String email;
    @Size(max = 20) private String phone;
    @Size(max = 30) private String taxCode;
    private String address;
}
