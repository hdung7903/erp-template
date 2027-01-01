package com.hdung7903.erp.modules.payroll.service;

import com.hdung7903.erp.modules.payroll.dto.PayrollPeriodDto;
import com.hdung7903.erp.modules.payroll.dto.PayrollTotalsDto;
import com.hdung7903.erp.modules.payroll.dto.PayslipDto;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.List;
import java.util.function.Function;

/**
 * Period export (.xlsx): one row per payslip with the full breakdown and a totals row. Text goes in as
 * string cells so a name starting with "=" is never evaluated as a formula (same rule as the timesheet export).
 */
@Service
public class PayrollExcelService {

    private record Col(String title, Function<PayslipDto, Object> value, boolean money) {
    }

    private static final List<Col> COLUMNS = List.of(
            new Col("Nhân viên", PayslipDto::getEmployeeName, false),
            new Col("Email", PayslipDto::getEmployeeEmail, false),
            new Col("Phòng ban", PayslipDto::getDepartmentName, false),
            new Col("Hợp đồng", PayslipDto::getContractCode, false),
            new Col("Lương cơ bản", PayslipDto::getBaseSalary, true),
            new Col("Công chuẩn", PayslipDto::getStandardDays, false),
            new Col("Ngày làm việc", PayslipDto::getWorkedDays, false),
            new Col("Nghỉ có lương", PayslipDto::getPaidLeaveDays, false),
            new Col("Nghỉ không lương", PayslipDto::getUnpaidLeaveDays, false),
            new Col("Công tính lương", PayslipDto::getPayableDays, false),
            new Col("Lương theo công", PayslipDto::getProratedSalary, true),
            new Col("Phụ cấp", PayslipDto::getAllowanceTotal, true),
            new Col("Thưởng", PayslipDto::getBonusTotal, true),
            new Col("Tổng thu nhập", PayslipDto::getGrossIncome, true),
            new Col("BHXH", PayslipDto::getSocialInsurance, true),
            new Col("BHYT", PayslipDto::getHealthInsurance, true),
            new Col("BHTN", PayslipDto::getUnemploymentInsurance, true),
            new Col("Người phụ thuộc", p -> p.getDependents(), false),
            new Col("Giảm trừ gia cảnh", PayslipDto::getFamilyDeduction, true),
            new Col("Thu nhập tính thuế", PayslipDto::getAssessableIncome, true),
            new Col("Thuế TNCN", PayslipDto::getPersonalIncomeTax, true),
            new Col("Khấu trừ khác", PayslipDto::getDeductionTotal, true),
            new Col("Thực lĩnh", PayslipDto::getNetPay, true));

    public byte[] export(PayrollPeriodDto period, List<PayslipDto> payslips) {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            CellStyle head = headStyle(wb);
            CellStyle money = numberStyle(wb, "#,##0");
            CellStyle days = numberStyle(wb, "0.##");
            CellStyle bold = boldStyle(wb);

            Sheet s = wb.createSheet("Bảng lương");
            Row title = s.createRow(0);
            title.createCell(0).setCellValue(String.format("Bảng lương tháng %02d/%d (%s)", period.getMonth(),
                    period.getYear(), period.getStatus()));
            title.getCell(0).setCellStyle(bold);

            Row h = s.createRow(2);
            for (int i = 0; i < COLUMNS.size(); i++) {
                Cell c = h.createCell(i);
                c.setCellValue(COLUMNS.get(i).title());
                c.setCellStyle(head);
            }
            int r = 3;
            for (PayslipDto p : payslips) {
                Row row = s.createRow(r++);
                for (int i = 0; i < COLUMNS.size(); i++) {
                    Col col = COLUMNS.get(i);
                    write(row, i, col.value().apply(p), col.money() ? money : days);
                }
            }
            PayrollTotalsDto t = period.getTotals();
            if (t != null) {
                Row total = s.createRow(r + 1);
                total.createCell(0).setCellValue("Tổng cộng (" + t.getEmployees() + " nhân viên)");
                total.getCell(0).setCellStyle(bold);
                write(total, index("Thưởng"), t.getBonuses(), money);
                write(total, index("Tổng thu nhập"), t.getGrossIncome(), money);
                write(total, index("Thuế TNCN"), t.getPersonalIncomeTax(), money);
                write(total, index("Khấu trừ khác"), t.getDeductions(), money);
                write(total, index("Thực lĩnh"), t.getNetPay(), money);
                Row ins = s.createRow(r + 2);
                ins.createCell(0).setCellValue("Tổng bảo hiểm người lao động");
                write(ins, index("Thực lĩnh"), t.getInsurance(), money);
            }
            for (int i = 0; i < COLUMNS.size(); i++) s.setColumnWidth(i, i < 2 ? 7000 : 4200);
            s.createFreezePane(1, 3);
            wb.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Không thể tạo tệp Excel.", e);
        }
    }

    public static String fileName(PayrollPeriodDto p) {
        return String.format("payroll-%d-%02d.xlsx", p.getYear(), p.getMonth());
    }

    private static int index(String title) {
        for (int i = 0; i < COLUMNS.size(); i++) if (COLUMNS.get(i).title().equals(title)) return i;
        throw new IllegalArgumentException(title);
    }

    private static void write(Row row, int col, Object v, CellStyle numberStyle) {
        if (v == null) return;
        Cell c = row.createCell(col);
        if (v instanceof BigDecimal b) {
            c.setCellValue(b.doubleValue());
            c.setCellStyle(numberStyle);
        } else if (v instanceof Number n) {
            c.setCellValue(n.doubleValue());
            c.setCellStyle(numberStyle);
        } else {
            c.setCellValue(String.valueOf(v));
        }
    }

    private static CellStyle headStyle(Workbook wb) {
        CellStyle st = wb.createCellStyle();
        Font f = wb.createFont();
        f.setBold(true);
        st.setFont(f);
        st.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
        st.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        st.setWrapText(true);
        return st;
    }

    private static CellStyle boldStyle(Workbook wb) {
        CellStyle st = wb.createCellStyle();
        Font f = wb.createFont();
        f.setBold(true);
        st.setFont(f);
        return st;
    }

    private static CellStyle numberStyle(Workbook wb, String format) {
        CellStyle st = wb.createCellStyle();
        st.setDataFormat(wb.createDataFormat().getFormat(format));
        return st;
    }
}
