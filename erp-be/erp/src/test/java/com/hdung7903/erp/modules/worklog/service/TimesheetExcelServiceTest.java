package com.hdung7903.erp.modules.worklog.service;

import com.hdung7903.erp.modules.worklog.dto.TimesheetDto;
import com.hdung7903.erp.modules.worklog.dto.WorkLogDto;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TimesheetExcelServiceTest {

    private final TimesheetExcelService service = new TimesheetExcelService();

    private TimesheetDto sheet(BigDecimal cost) {
        LocalDate d = LocalDate.of(2026, 12, 14);
        return TimesheetDto.builder().from(d).to(d.plusDays(1)).totalHours(new BigDecimal("9.50")).totalCost(cost)
                .hoursByDate(Map.of(d, new BigDecimal("8"), d.plusDays(1), new BigDecimal("1.50")))
                .members(List.of(TimesheetDto.MemberSummary.builder().userId(UUID.randomUUID()).userName("Nguyễn Văn An")
                        .levelName("Middle Developer").hours(new BigDecimal("9.50"))
                        .hourlyRate(new BigDecimal("200000")).cost(cost).build()))
                .entries(List.of(WorkLogDto.builder().workDate(d).userName("Nguyễn Văn An").projectKey("HDW")
                        .issueKey("HDW-1").issueTitle("Đăng nhập").hours(new BigDecimal("8"))
                        .description("=HYPERLINK(\"http://evil\")").build()))
                .build();
    }

    private Workbook read(byte[] bytes) throws Exception {
        return new XSSFWorkbook(new ByteArrayInputStream(bytes));
    }

    @Test
    void writesSummaryEntriesAndDailyHoursWithCost() throws Exception {
        try (Workbook wb = read(service.export(sheet(new BigDecimal("1900000"))))) {
            Sheet summary = wb.getSheet("Tổng hợp");
            assertEquals("Nguyễn Văn An", summary.getRow(3).getCell(0).getStringCellValue());
            assertEquals(9.5, summary.getRow(3).getCell(2).getNumericCellValue(), 0.001);
            assertEquals(1_900_000, summary.getRow(3).getCell(4).getNumericCellValue(), 0.001);
            assertEquals("Chi phí (VND)", summary.getRow(2).getCell(4).getStringCellValue());

            Sheet entries = wb.getSheet("Chi tiết");
            assertEquals("HDW-1", entries.getRow(1).getCell(3).getStringCellValue());
            assertEquals(2, wb.getSheet("Theo ngày").getLastRowNum());
        }
    }

    @Test
    void omitsCostColumnsWhenCostIsNotVisible() throws Exception {
        try (Workbook wb = read(service.export(sheet(null)))) {
            Sheet summary = wb.getSheet("Tổng hợp");
            assertEquals(3, summary.getRow(2).getLastCellNum());
        }
    }

    @Test
    void textStartingWithEqualsStaysAString() throws Exception {
        try (Workbook wb = read(service.export(sheet(null)))) {
            var cell = wb.getSheet("Chi tiết").getRow(1).getCell(6);
            assertEquals(CellType.STRING, cell.getCellType());
            assertTrue(cell.getStringCellValue().startsWith("="));
        }
    }
}
