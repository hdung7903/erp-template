package com.hdung7903.erp.shared.exception;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Standard API error response body returned by {@link GlobalExceptionHandler}.
 *
 * Example JSON:
 * {
 *   "timestamp": "2026-05-30T09:00:00",
 *   "status": 400,
 *   "error": "Validation Failed",
 *   "message": "Dữ liệu không hợp lệ...",
 *   "fieldErrors": {
 *     "fullName": "Họ và tên không được để trống",
 *     "email": "Email không đúng định dạng"
 *   }
 * }
 */
@Data
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiErrorResponse {
    private LocalDateTime timestamp;
    private int status;
    private String error;
    private String message;
    /** Field-level validation errors. Only present for 400 validation failures. */
    private Map<String, String> fieldErrors;
}
