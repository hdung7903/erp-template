package com.hdung7903.erp.modules.hrm.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmployeeDto {
    private UUID id;
    private String fullName;
    private String email;
    private String phone;
    private String department;
    private String role;
    private String level;
    private LocalDate joinDate;
    private List<String> skills;
    private String identityNumber;
    private String bankAccount;
    private String bankName;
    private String status;

    /**
     * Mật khẩu tạm thời — CHỈ trả về một lần duy nhất khi admin tạo tài khoản mới.
     * Không được lưu trong DB (chỉ present ở response tạo mới).
     * Null ở tất cả các response khác (list, get by id, ...).
     */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String temporaryPassword;
}
