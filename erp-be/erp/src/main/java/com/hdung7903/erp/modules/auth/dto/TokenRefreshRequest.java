package com.hdung7903.erp.modules.auth.dto;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
@Data
public class TokenRefreshRequest {
    @NotBlank
    private String refreshToken;
}
