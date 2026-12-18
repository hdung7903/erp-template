package com.hdung7903.erp.modules.hrm.controller;

import com.hdung7903.erp.modules.hrm.dto.OnboardEmployeeRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Unit Test cho OnboardEmployeeRequest DTO validation.
 *
 * Strategy: dùng jakarta.validation.Validator trực tiếp — không cần Spring context.
 * Nhanh (< 100ms), không cần DB, không cần server.
 *
 * Test Coverage:
 *  1. Happy path — payload hợp lệ không có violation nào
 *  2. Required fields — @NotBlank / @NotNull violations
 *  3. Format — @Email / @Pattern violations (phone, CCCD, tên)
 *  4. Optional fields — phone / identityNumber null/empty vẫn pass
 */
@DisplayName("OnboardEmployeeRequest — Bean Validation")
class OnboardEmployeeRequestValidationTest {

    private static Validator validator;

    private static final UUID DEPT_ID  = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID LEVEL_ID = UUID.fromString("eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee");

    @BeforeAll
    static void setUpValidator() {
        try (ValidatorFactory factory = Validation.buildDefaultValidatorFactory()) {
            validator = factory.getValidator();
        }
    }

    // ─── Builder helper ──────────────────────────────────────────────────────

    private OnboardEmployeeRequest validRequest() {
        return OnboardEmployeeRequest.builder()
                .fullName("Nguyễn Văn An")
                .email("an.nguyen@hdung7903.id.vn")
                .phone("0987654321")
                .identityNumber("001234567890")
                .departmentId(DEPT_ID)
                .levelId(LEVEL_ID)
                .joinDate(LocalDate.of(2026, 6, 1))
                .skills(List.of("Java", "Spring Boot"))
                .bankName("Techcombank")
                .bankAccount("19012345678901")
                .roleName("DEVELOPER")
                .build();
    }

    /** Trả về set field name bị vi phạm */
    private Set<String> violatedFields(OnboardEmployeeRequest req) {
        return validator.validate(req).stream()
                .map(v -> v.getPropertyPath().toString())
                .collect(Collectors.toSet());
    }

    /** Trả về message của field cụ thể */
    private String messageOf(OnboardEmployeeRequest req, String field) {
        return validator.validate(req).stream()
                .filter(v -> v.getPropertyPath().toString().equals(field))
                .map(ConstraintViolation::getMessage)
                .findFirst()
                .orElse(null);
    }

    // ═════════════════════════════════════════════════════════════════════════
    //  1. HAPPY PATH
    // ═════════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("Happy Path")
    class HappyPath {

        @Test
        @DisplayName("Payload hợp lệ đầy đủ → không có violation nào")
        void fullValidPayload_noViolations() {
            var violations = validator.validate(validRequest());
            assertThat(violations).isEmpty();
        }

        @Test
        @DisplayName("Tên tiếng Việt đầy đủ dấu → pass")
        void vietnameseFullName_passes() {
            var req = validRequest();
            req.setFullName("Đặng Thị Mỹ Linh");
            assertThat(violatedFields(req)).doesNotContain("fullName");
        }

        @Test
        @DisplayName("Tên có dấu nháy đơn (O'Brien) → pass")
        void nameWithApostrophe_passes() {
            var req = validRequest();
            req.setFullName("O'Brien");
            assertThat(violatedFields(req)).doesNotContain("fullName");
        }

        @Test
        @DisplayName("SĐT dạng +84 → pass")
        void phoneWithPlus84_passes() {
            var req = validRequest();
            req.setPhone("+84987654321");
            assertThat(violatedFields(req)).doesNotContain("phone");
        }

        @Test
        @DisplayName("Payload chỉ required fields (phone/CCCD null) → pass")
        void requiredFieldsOnly_passes() {
            var req = validRequest();
            req.setPhone(null);
            req.setIdentityNumber(null);
            req.setSkills(null);
            req.setBankName(null);
            req.setBankAccount(null);
            assertThat(validator.validate(req)).isEmpty();
        }
    }

    // ═════════════════════════════════════════════════════════════════════════
    //  2. REQUIRED FIELD VIOLATIONS (@NotBlank / @NotNull)
    // ═════════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("Required Field Violations")
    class RequiredFields {

        @Test
        @DisplayName("fullName null → violation với message 'Họ và tên không được để trống'")
        void nullFullName_hasViolation() {
            var req = validRequest();
            req.setFullName(null);
            assertThat(messageOf(req, "fullName")).isEqualTo("Họ và tên không được để trống");
        }

        @Test
        @DisplayName("fullName blank → violation @NotBlank")
        void blankFullName_hasViolation() {
            var req = validRequest();
            req.setFullName("   ");
            assertThat(violatedFields(req)).contains("fullName");
        }

        @Test
        @DisplayName("email null → violation với message 'Email công ty không được để trống'")
        void nullEmail_hasViolation() {
            var req = validRequest();
            req.setEmail(null);
            assertThat(messageOf(req, "email")).isEqualTo("Email công ty không được để trống");
        }

        @Test
        @DisplayName("departmentId null → violation với message 'Phòng ban không được để trống'")
        void nullDepartmentId_hasViolation() {
            var req = validRequest();
            req.setDepartmentId(null);
            assertThat(messageOf(req, "departmentId")).isEqualTo("Phòng ban không được để trống");
        }

        @Test
        @DisplayName("levelId null → violation với message 'Cấp bậc không được để trống'")
        void nullLevelId_hasViolation() {
            var req = validRequest();
            req.setLevelId(null);
            assertThat(messageOf(req, "levelId")).isEqualTo("Cấp bậc không được để trống");
        }

        @Test
        @DisplayName("joinDate null → violation với message 'Ngày vào làm không được để trống'")
        void nullJoinDate_hasViolation() {
            var req = validRequest();
            req.setJoinDate(null);
            assertThat(messageOf(req, "joinDate")).isEqualTo("Ngày vào làm không được để trống");
        }

        @Test
        @DisplayName("roleName null → violation với message 'Chức vụ không được để trống'")
        void nullRoleName_hasViolation() {
            var req = validRequest();
            req.setRoleName(null);
            assertThat(messageOf(req, "roleName")).isEqualTo("Chức vụ không được để trống");
        }

        @Test
        @DisplayName("Tất cả required null → ≥5 violations cùng lúc")
        void allRequiredNull_multipleViolations() {
            var req = OnboardEmployeeRequest.builder().build();
            assertThat(violatedFields(req))
                    .contains("fullName", "email", "departmentId", "levelId", "joinDate", "roleName")
                    .hasSizeGreaterThanOrEqualTo(5);
        }
    }

    // ═════════════════════════════════════════════════════════════════════════
    //  3. FORMAT VIOLATIONS (@Email / @Pattern)
    // ═════════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("Format Violations")
    class FormatViolations {

        // ── Email ──────────────────────────────────────────────────────────

        @Test
        @DisplayName("Email không có @ → violation @Email")
        void emailWithoutAt_hasViolation() {
            var req = validRequest();
            req.setEmail("notanemail.com");
            assertThat(messageOf(req, "email")).isEqualTo("Email không đúng định dạng");
        }

        @Test
        @DisplayName("Email không có domain → violation @Email")
        void emailNoDomain_hasViolation() {
            var req = validRequest();
            req.setEmail("user@");
            assertThat(violatedFields(req)).contains("email");
        }

        @Test
        @DisplayName("Email hợp lệ → không có violation")
        void validEmail_passes() {
            var req = validRequest();
            req.setEmail("user.name+tag@subdomain.example.vn");
            assertThat(violatedFields(req)).doesNotContain("email");
        }

        // ── Phone ─────────────────────────────────────────────────────────

        @Test
        @DisplayName("SĐT '123' (quá ngắn) → violation với message đúng")
        void tooShortPhone_hasViolation() {
            var req = validRequest();
            req.setPhone("123");
            assertThat(messageOf(req, "phone"))
                    .isEqualTo("Số điện thoại không đúng định dạng (VD: 0987654321 hoặc +84987654321)");
        }

        @Test
        @DisplayName("SĐT '01234567890' (đầu số cũ) → violation @Pattern")
        void oldPhoneFormat_hasViolation() {
            var req = validRequest();
            req.setPhone("01234567890");
            assertThat(violatedFields(req)).contains("phone");
        }

        @Test
        @DisplayName("SĐT có chữ cái → violation @Pattern")
        void phoneWithLetters_hasViolation() {
            var req = validRequest();
            req.setPhone("0987654abc");
            assertThat(violatedFields(req)).contains("phone");
        }

        @Test
        @DisplayName("SĐT null (optional) → không có violation")
        void nullPhone_noViolation() {
            var req = validRequest();
            req.setPhone(null);
            assertThat(violatedFields(req)).doesNotContain("phone");
        }

        @Test
        @DisplayName("SĐT empty string (optional) → không có violation")
        void emptyPhone_noViolation() {
            var req = validRequest();
            req.setPhone("");
            assertThat(violatedFields(req)).doesNotContain("phone");
        }

        // ── CCCD (identityNumber) ─────────────────────────────────────────

        @Test
        @DisplayName("CCCD '12345' (5 số, thiếu) → violation với message đúng")
        void tooShortCccd_hasViolation() {
            var req = validRequest();
            req.setIdentityNumber("12345");
            assertThat(messageOf(req, "identityNumber")).isEqualTo("Số CCCD phải gồm đúng 12 chữ số");
        }

        @Test
        @DisplayName("CCCD 13 số (dài quá) → violation @Pattern")
        void tooLongCccd_hasViolation() {
            var req = validRequest();
            req.setIdentityNumber("0012345678901");
            assertThat(violatedFields(req)).contains("identityNumber");
        }

        @Test
        @DisplayName("CCCD có chữ cái → violation @Pattern")
        void cccdWithLetters_hasViolation() {
            var req = validRequest();
            req.setIdentityNumber("ABC123456789");
            assertThat(violatedFields(req)).contains("identityNumber");
        }

        @Test
        @DisplayName("CCCD null (optional) → không có violation")
        void nullCccd_noViolation() {
            var req = validRequest();
            req.setIdentityNumber(null);
            assertThat(violatedFields(req)).doesNotContain("identityNumber");
        }

        @Test
        @DisplayName("CCCD empty string (optional) → không có violation")
        void emptyCccd_noViolation() {
            var req = validRequest();
            req.setIdentityNumber("");
            assertThat(violatedFields(req)).doesNotContain("identityNumber");
        }

        // ── fullName @Pattern ─────────────────────────────────────────────

        @Test
        @DisplayName("Tên có số (Nguyen123) → violation @Pattern")
        void nameWithNumbers_hasViolation() {
            var req = validRequest();
            req.setFullName("Nguyen123");
            assertThat(messageOf(req, "fullName"))
                    .isEqualTo("Họ và tên chỉ chứa chữ cái, khoảng trắng và dấu nháy đơn");
        }

        @Test
        @DisplayName("Tên có ký tự đặc biệt (@, !) → violation @Pattern")
        void nameWithSpecialChars_hasViolation() {
            var req = validRequest();
            req.setFullName("Nguyen @Van!");
            assertThat(violatedFields(req)).contains("fullName");
        }

        @Test
        @DisplayName("Tên chỉ 1 ký tự → pass (không giới hạn min length trong pattern)")
        void singleCharName_passesPattern() {
            var req = validRequest();
            req.setFullName("A");
            // @Pattern chỉ check ký tự hợp lệ, @NotBlank đảm bảo không rỗng
            assertThat(violatedFields(req)).doesNotContain("fullName");
        }
    }
}
