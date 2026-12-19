package com.hdung7903.erp.modules.worklog.service;

import com.hdung7903.erp.modules.worklog.dto.TimesheetDto;
import com.hdung7903.erp.modules.worklog.dto.WorkLogDto;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.Map;

/**
 * Renders a {@link TimesheetDto} as an .xlsx workbook: a summary per person (with cost when the
 * caller is allowed to see it), every worklog entry, and hours per day. Text goes in as string
 * cells, so values starting with "=" are never evaluated as formulas by Excel.
 */
@Service
public class TimesheetExcelService {

    public byte[] export(TimesheetDto t) {
        boolean withCost = t.getTotalCost() != null;
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            CellStyle head = headStyle(wb);
            CellStyle hours = numberStyle(wb, "0.00");
            CellStyle money = numberStyle(wb, "#,##0");
            CellStyle bold = boldStyle(wb);

            summary(wb.createSheet("Tổng hợp"), t, withCost, head, hours, money, bold);
            entries(wb.createSheet("Chi tiết"), t, head, hours);
            byDate(wb.createSheet("Theo ngày"), t, head, hours, bold);

            wb.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Không thể tạo tệp Excel.", e);
        }
    }

    private void summary(Sheet s, TimesheetDto t, boolean withCost, CellStyle head, CellStyle hours, CellStyle money, CellStyle bold) {
        row(s, 0).createCell(0).setCellValue("Timesheet " + t.getFrom() + " → " + t.getTo());
        s.getRow(0).getCell(0).setCellStyle(bold);
        Row h = s.createRow(2);
        String[] titles = withCost
                ? new String[]{"Nhân sự", "Cấp bậc", "Số giờ", "Đơn giá (VND/giờ)", "Chi phí (VND)"}
                : new String[]{"Nhân sự", "Cấp bậc", "Số giờ"};
        header(h, titles, head);
        int r = 3;
        if (t.getMembers() != null) {
            for (TimesheetDto.MemberSummary m : t.getMembers()) {
                Row row = s.createRow(r++);
                row.createCell(0).setCellValue(nz(m.getUserName()));
                row.createCell(1).setCellValue(nz(m.getLevelName()));
                number(row, 2, m.getHours(), hours);
                if (withCost) {
                    number(row, 3, m.getHourlyRate(), money);
                    number(row, 4, m.getCost(), money);
                }
            }
        }
        Row total = s.createRow(r + 1);
        total.createCell(0).setCellValue("Tổng cộng");
        total.getCell(0).setCellStyle(bold);
        number(total, 2, t.getTotalHours(), hours);
        if (withCost) number(total, 4, t.getTotalCost(), money);
        widths(s, titles.length);
    }

    private void entries(Sheet s, TimesheetDto t, CellStyle head, CellStyle hours) {
        String[] titles = {"Ngày", "Nhân sự", "Dự án", "Issue", "Tiêu đề", "Số giờ", "Ghi chú"};
        header(s.createRow(0), titles, head);
        int r = 1;
        if (t.getEntries() != null) {
            for (WorkLogDto e : t.getEntries()) {
                Row row = s.createRow(r++);
                row.createCell(0).setCellValue(String.valueOf(e.getWorkDate()));
                row.createCell(1).setCellValue(nz(e.getUserName()));
                row.createCell(2).setCellValue(nz(e.getProjectKey()));
                row.createCell(3).setCellValue(nz(e.getIssueKey()));
                row.createCell(4).setCellValue(nz(e.getIssueTitle()));
                number(row, 5, e.getHours(), hours);
                row.createCell(6).setCellValue(nz(e.getDescription()));
            }
        }
        widths(s, titles.length);
    }

    private void byDate(Sheet s, TimesheetDto t, CellStyle head, CellStyle hours, CellStyle bold) {
        header(s.createRow(0), new String[]{"Ngày", "Số giờ"}, head);
        int r = 1;
        if (t.getHoursByDate() != null) {
            for (Map.Entry<java.time.LocalDate, BigDecimal> e : t.getHoursByDate().entrySet()) {
                Row row = s.createRow(r++);
                row.createCell(0).setCellValue(e.getKey().toString());
                number(row, 1, e.getValue(), hours);
            }
        }
        widths(s, 2);
    }

    private static Row row(Sheet s, int i) {
        return s.createRow(i);
    }

    private static void header(Row row, String[] titles, CellStyle style) {
        for (int i = 0; i < titles.length; i++) {
            Cell c = row.createCell(i);
            c.setCellValue(titles[i]);
            c.setCellStyle(style);
        }
    }

    private static void number(Row row, int col, BigDecimal v, CellStyle style) {
        if (v == null) return;
        Cell c = row.createCell(col);
        c.setCellValue(v.doubleValue());
        c.setCellStyle(style);
    }

    private static void widths(Sheet s, int cols) {
        for (int i = 0; i < cols; i++) {
            s.setColumnWidth(i, i == 4 ? 14000 : 5500);
        }
    }

    private static String nz(String v) {
        return v == null ? "" : v;
    }

    private static CellStyle headStyle(Workbook wb) {
        CellStyle st = wb.createCellStyle();
        Font f = wb.createFont();
        f.setBold(true);
        st.setFont(f);
        st.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
        st.setFillPattern(FillPatternType.SOLID_FOREGROUND);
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
