package com.hdung7903.erp.modules.payroll;

import com.hdung7903.erp.modules.payroll.dto.PayrollAdjustmentDto;
import com.hdung7903.erp.modules.payroll.dto.PayrollPeriodDto;
import com.hdung7903.erp.modules.payroll.dto.PayrollTotalsDto;
import com.hdung7903.erp.modules.payroll.dto.PayslipDto;
import com.hdung7903.erp.modules.payroll.service.PayrollExcelService;
import com.hdung7903.erp.modules.payroll.service.PayslipPdfService;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class PayrollOutputsTest {

    static PayslipDto slip(String name) {
        return PayslipDto.builder().id(UUID.randomUUID()).year(2027).month(2).periodStatus("APPROVED")
                .employeeName(name).employeeEmail("nv.a@hdung7903.id.vn").departmentName("Dev").contractCode("HD-1")
                .baseSalary(bd(20_000_000)).standardDays(bd(20)).workedDays(bd(19)).paidLeaveDays(bd(1))
                .unpaidLeaveDays(BigDecimal.ZERO).payableDays(bd(20)).proratedSalary(bd(20_000_000))
                .allowanceTotal(bd(730_000)).bonusTotal(bd(1_000_000)).deductionTotal(bd(500_000))
                .grossIncome(bd(21_730_000)).socialInsurance(bd(1_600_000)).healthInsurance(bd(300_000))
                .unemploymentInsurance(bd(200_000)).insuranceTotal(bd(2_100_000)).dependents(1)
                .familyDeduction(bd(15_400_000)).assessableIncome(bd(4_230_000)).personalIncomeTax(bd(211_500))
                .netPay(bd(18_918_500))
                .allowances(List.of(new PayslipDto.PayslipLineDto("mealAllowance", bd(730_000))))
                .adjustments(List.of(
                        PayrollAdjustmentDto.builder().type("BONUS").amount(bd(1_000_000)).reason("Thưởng dự án").build(),
                        PayrollAdjustmentDto.builder().type("DEDUCTION").amount(bd(500_000)).reason("Tạm ứng").build()))
                .build();
    }

    static BigDecimal bd(long v) {
        return BigDecimal.valueOf(v);
    }

    @Test
    void pdfRendersVietnameseNamesAndSafeFileName() {
        PayslipDto p = slip("Nguyễn Văn Á");
        byte[] pdf = new PayslipPdfService().render(p);
        assertThat(new String(pdf, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
        assertThat(pdf.length).isGreaterThan(1000);
        assertThat(PayslipPdfService.fileName(p)).isEqualTo("payslip-2027-02-nv.a.pdf");
        p.setEmployeeEmail(null);
        assertThat(PayslipPdfService.fileName(p)).isEqualTo("payslip-2027-02-employee.pdf");
    }

    @Test
    void excelHasOneRowPerPayslipAndNeverEvaluatesFormulas() throws Exception {
        PayrollPeriodDto period = PayrollPeriodDto.builder().year(2027).month(2).status("APPROVED")
                .totals(PayrollTotalsDto.builder().employees(2).grossIncome(bd(43_460_000)).insurance(bd(4_200_000))
                        .personalIncomeTax(bd(423_000)).bonuses(bd(2_000_000)).deductions(bd(1_000_000))
                        .netPay(bd(37_837_000)).build()).build();
        byte[] file = new PayrollExcelService().export(period, List.of(slip("=HYPERLINK(\"x\")"), slip("B")));
        try (Workbook wb = new XSSFWorkbook(new ByteArrayInputStream(file))) {
            Sheet s = wb.getSheet("Bảng lương");
            assertThat(s.getRow(2).getCell(0).getStringCellValue()).isEqualTo("Nhân viên");
            assertThat(s.getRow(3).getCell(0).getStringCellValue()).isEqualTo("=HYPERLINK(\"x\")");
            assertThat(s.getRow(3).getCell(0).getCellType()).isEqualTo(org.apache.poi.ss.usermodel.CellType.STRING);
            assertThat(s.getRow(4).getCell(22).getNumericCellValue()).isEqualTo(18_918_500d);
            assertThat(s.getRow(6).getCell(0).getStringCellValue()).contains("2 nhân viên");
        }
        assertThat(PayrollExcelService.fileName(period)).isEqualTo("payroll-2027-02.xlsx");
    }
}
