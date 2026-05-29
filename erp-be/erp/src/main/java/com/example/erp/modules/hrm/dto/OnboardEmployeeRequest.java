package com.example.erp.modules.hrm.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OnboardEmployeeRequest {
    @NotBlank(message = "Họ và tên không được để trống")
    private String fullName;

    @NotBlank(message = "Email công ty không được để trống")
    @Email(message = "Email không đúng định dạng")
    private String email;

    @NotBlank(message = "Số điện thoại không được để trống")
    private String phone;

    @NotBlank(message = "Số định danh (CCCD) không được để trống")
    private String identityNumber;

    @NotNull(message = "Phòng ban không được để trống")
    private UUID departmentId;

    private UUID levelId;

    @NotNull(message = "Ngày vào làm không được để trống")
    private LocalDate joinDate;

    private List<String> skills;

    @NotBlank(message = "Ngân hàng giao dịch không được để trống")
    private String bankName;

    @NotBlank(message = "Số tài khoản ngân hàng không được để trống")
    private String bankAccount;

    private String roleName; // E.g. ADMIN, HR_MANAGER, PROJECT_MANAGER, DEVELOPER
}
