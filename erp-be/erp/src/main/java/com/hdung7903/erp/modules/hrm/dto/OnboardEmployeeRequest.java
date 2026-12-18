package com.hdung7903.erp.modules.hrm.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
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
    @Pattern(
        regexp = "^[a-zA-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝàáâãèéêìíòóôõùúýĂăĐđĨĩŨũƠơƯưẠ-ỹ\\s']+$",
        message = "Họ và tên chỉ chứa chữ cái, khoảng trắng và dấu nháy đơn"
    )
    private String fullName;

    @NotBlank(message = "Email công ty không được để trống")
    @Email(message = "Email không đúng định dạng")
    private String email;

    /**
     * Số điện thoại — tùy chọn, nhưng nếu nhập thì phải đúng định dạng VN.
     * Hỗ trợ: 0xxxxxxxxx hoặc +84xxxxxxxxx (đầu số 3, 5, 7, 8, 9).
     */
    @Pattern(
        regexp = "^$|^(0|\\+84)(3|5|7|8|9)[0-9]{8}$",
        message = "Số điện thoại không đúng định dạng (VD: 0987654321 hoặc +84987654321)"
    )
    private String phone;

    /**
     * Số CCCD — tùy chọn, nhưng nếu nhập thì phải là 12 chữ số.
     */
    @Pattern(
        regexp = "^$|^[0-9]{12}$",
        message = "Số CCCD phải gồm đúng 12 chữ số"
    )
    private String identityNumber;

    @NotNull(message = "Phòng ban không được để trống")
    private UUID departmentId;

    @NotNull(message = "Cấp bậc không được để trống")
    private UUID levelId;

    @NotNull(message = "Ngày vào làm không được để trống")
    private LocalDate joinDate;

    private List<String> skills;

    private String bankName;

    private String bankAccount;

    @NotBlank(message = "Chức vụ không được để trống")
    private String roleName;
}
