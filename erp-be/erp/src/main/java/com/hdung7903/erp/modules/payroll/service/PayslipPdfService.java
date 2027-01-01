package com.hdung7903.erp.modules.payroll.service;

import com.hdung7903.erp.modules.payroll.dto.PayrollAdjustmentDto;
import com.hdung7903.erp.modules.payroll.dto.PayslipDto;
import org.openpdf.text.Document;
import org.openpdf.text.DocumentException;
import org.openpdf.text.Element;
import org.openpdf.text.Font;
import org.openpdf.text.PageSize;
import org.openpdf.text.Paragraph;
import org.openpdf.text.Phrase;
import org.openpdf.text.pdf.BaseFont;
import org.openpdf.text.pdf.PdfPCell;
import org.openpdf.text.pdf.PdfPTable;
import org.openpdf.text.pdf.PdfWriter;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.Locale;

/**
 * Renders one payslip as an A4 PDF (OpenPDF, embedded DejaVu Sans for Vietnamese diacritics, same as
 * {@code InvoicePdfService}). Access control is done by the caller before the DTO is built.
 */
@Service
public class PayslipPdfService {

    static final String COMPANY = "hdung7903 Workspace";

    public byte[] render(PayslipDto p) {
        try {
            BaseFont regular = font("fonts/DejaVuSans.ttf");
            BaseFont bold = font("fonts/DejaVuSans-Bold.ttf");
            Font h1 = new Font(bold, 18), h2 = new Font(bold, 11), body = new Font(regular, 10),
                    muted = new Font(regular, 8, Font.NORMAL, Color.GRAY), strong = new Font(bold, 10);

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            Document doc = new Document(PageSize.A4, 48, 48, 48, 48);
            PdfWriter.getInstance(doc, out);
            doc.open();

            doc.add(new Paragraph("PHIẾU LƯƠNG / PAYSLIP", h1));
            doc.add(new Paragraph(String.format("Tháng %02d/%d  ·  %s", p.getMonth(), p.getYear(), COMPANY), strong));
            doc.add(new Paragraph(" "));

            PdfPTable who = new PdfPTable(new float[]{1, 2});
            who.setWidthPercentage(100);
            kv(who, "Nhân viên", p.getEmployeeName(), body, strong);
            kv(who, "Email", p.getEmployeeEmail(), body, body);
            kv(who, "Phòng ban", nz(p.getDepartmentName()), body, body);
            kv(who, "Hợp đồng", nz(p.getContractCode()), body, body);
            kv(who, "Lương cơ bản", vnd(p.getBaseSalary()), body, body);
            kv(who, "Ngày công", days(p.getPayableDays()) + " / " + days(p.getStandardDays())
                    + " (làm việc " + days(p.getWorkedDays()) + ", nghỉ có lương " + days(p.getPaidLeaveDays())
                    + ", nghỉ không lương " + days(p.getUnpaidLeaveDays()) + ")", body, body);
            kv(who, "Người phụ thuộc", String.valueOf(p.getDependents()), body, body);
            doc.add(who);
            doc.add(new Paragraph(" "));

            PdfPTable t = new PdfPTable(new float[]{3, 1.4f});
            t.setWidthPercentage(100);
            head(t, "Khoản mục", strong);
            head(t, "Số tiền (VND)", strong);
            section(t, "Thu nhập", h2);
            row(t, "Lương theo ngày công", p.getProratedSalary(), body);
            if (p.getAllowances() != null) {
                for (PayslipDto.PayslipLineDto a : p.getAllowances()) row(t, "Phụ cấp: " + a.getName(), a.getAmount(), body);
            }
            if (p.getAdjustments() != null) {
                for (PayrollAdjustmentDto a : p.getAdjustments()) {
                    if ("BONUS".equals(a.getType())) row(t, "Thưởng: " + a.getReason(), a.getAmount(), body);
                }
            }
            row(t, "Tổng thu nhập (gross)", p.getGrossIncome(), strong);
            section(t, "Khấu trừ", h2);
            row(t, "BHXH", p.getSocialInsurance(), body);
            row(t, "BHYT", p.getHealthInsurance(), body);
            row(t, "BHTN", p.getUnemploymentInsurance(), body);
            row(t, "Giảm trừ gia cảnh (không trừ vào lương)", p.getFamilyDeduction(), muted);
            row(t, "Thu nhập tính thuế", p.getAssessableIncome(), muted);
            row(t, "Thuế TNCN", p.getPersonalIncomeTax(), body);
            if (p.getAdjustments() != null) {
                for (PayrollAdjustmentDto a : p.getAdjustments()) {
                    if ("DEDUCTION".equals(a.getType())) row(t, "Khấu trừ khác: " + a.getReason(), a.getAmount(), body);
                }
            }
            PdfPCell netLabel = new PdfPCell(new Phrase("THỰC LĨNH (NET)", h2));
            netLabel.setPadding(7);
            netLabel.setBackgroundColor(new Color(232, 245, 233));
            t.addCell(netLabel);
            PdfPCell netValue = new PdfPCell(new Phrase(vnd(p.getNetPay()), h2));
            netValue.setPadding(7);
            netValue.setHorizontalAlignment(Element.ALIGN_RIGHT);
            netValue.setBackgroundColor(new Color(232, 245, 233));
            t.addCell(netValue);
            doc.add(t);

            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("Trạng thái kỳ lương: " + statusLabel(p.getPeriodStatus()), body));
            doc.add(new Paragraph("Phiếu lương tạo tự động. Tỷ lệ bảo hiểm, giảm trừ và biểu thuế lấy theo cấu hình lương "
                    + "do HR quản lý tại thời điểm tính. Thắc mắc vui lòng liên hệ phòng Nhân sự.", muted));
            doc.close();
            return out.toByteArray();
        } catch (DocumentException | IOException e) {
            throw new IllegalStateException("Không thể tạo phiếu lương PDF.", e);
        }
    }

    public static String fileName(PayslipDto p) {
        String slug = p.getEmployeeEmail() == null ? "employee" : p.getEmployeeEmail().split("@")[0].replaceAll("[^A-Za-z0-9._-]", "");
        return String.format("payslip-%d-%02d-%s.pdf", p.getYear(), p.getMonth(), slug);
    }

    private static BaseFont font(String path) throws IOException, DocumentException {
        try (InputStream in = new ClassPathResource(path).getInputStream()) {
            return BaseFont.createFont(path, BaseFont.IDENTITY_H, BaseFont.EMBEDDED, true, in.readAllBytes(), null);
        }
    }

    private static void kv(PdfPTable t, String k, String v, Font kf, Font vf) {
        PdfPCell a = new PdfPCell(new Phrase(k, kf));
        a.setBorder(0);
        a.setPadding(3);
        PdfPCell b = new PdfPCell(new Phrase(v == null ? "" : v, vf));
        b.setBorder(0);
        b.setPadding(3);
        t.addCell(a);
        t.addCell(b);
    }

    private static void head(PdfPTable t, String text, Font f) {
        PdfPCell c = new PdfPCell(new Phrase(text, f));
        c.setBackgroundColor(new Color(240, 240, 240));
        c.setPadding(6);
        t.addCell(c);
    }

    private static void section(PdfPTable t, String text, Font f) {
        PdfPCell c = new PdfPCell(new Phrase(text, f));
        c.setColspan(2);
        c.setPadding(6);
        c.setBackgroundColor(new Color(250, 250, 250));
        t.addCell(c);
    }

    private static void row(PdfPTable t, String label, BigDecimal amount, Font f) {
        PdfPCell a = new PdfPCell(new Phrase(label, f));
        a.setPadding(5);
        t.addCell(a);
        PdfPCell b = new PdfPCell(new Phrase(vnd(amount), f));
        b.setPadding(5);
        b.setHorizontalAlignment(Element.ALIGN_RIGHT);
        t.addCell(b);
    }

    static String vnd(BigDecimal amount) {
        return amount == null ? "0" : NumberFormat.getIntegerInstance(Locale.forLanguageTag("vi-VN")).format(amount);
    }

    private static String days(BigDecimal d) {
        return d == null ? "0" : d.stripTrailingZeros().toPlainString();
    }

    private static String nz(String v) {
        return v == null || v.isBlank() ? "-" : v;
    }

    private static String statusLabel(String status) {
        if (status == null) return "-";
        return switch (status) {
            case "DRAFT" -> "Nháp";
            case "CALCULATED" -> "Đã tính, chờ duyệt";
            case "APPROVED" -> "Đã duyệt";
            case "PAID" -> "Đã trả";
            default -> status;
        };
    }
}
