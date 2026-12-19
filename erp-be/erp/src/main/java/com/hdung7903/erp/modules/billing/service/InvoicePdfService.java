package com.hdung7903.erp.modules.billing.service;

import com.hdung7903.erp.modules.billing.entity.Client;
import com.hdung7903.erp.modules.billing.entity.ClientContract;
import com.hdung7903.erp.modules.billing.entity.ContractMilestone;
import com.hdung7903.erp.modules.billing.repository.ContractMilestoneRepository;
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
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.UUID;

/**
 * Renders a milestone of a fixed-price contract as a PDF invoice. DejaVu Sans is embedded because
 * the built-in PDF fonts cannot render Vietnamese diacritics. Amounts are VND (see ADR-0007).
 */
@Service
@RequiredArgsConstructor
public class InvoicePdfService {

    static final String SELLER = "hdung7903 Workspace";
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final ContractMilestoneRepository milestoneRepository;

    @Transactional(readOnly = true)
    public byte[] invoiceForMilestone(UUID milestoneId) {
        ContractMilestone m = milestoneRepository.findById(milestoneId)
                .orElseThrow(() -> new NoSuchElementException("Milestone không tồn tại."));
        return render(m);
    }

    public static String invoiceNumber(ContractMilestone m) {
        return "INV-" + m.getContract().getProject().getProjectKey() + "-"
                + m.getId().toString().substring(0, 8).toUpperCase(Locale.ROOT);
    }

    static byte[] render(ContractMilestone m) {
        ClientContract contract = m.getContract();
        Client client = contract.getClient();
        try {
            BaseFont regular = font("fonts/DejaVuSans.ttf");
            BaseFont bold = font("fonts/DejaVuSans-Bold.ttf");
            Font h1 = new Font(bold, 20), h2 = new Font(bold, 11), body = new Font(regular, 10),
                    muted = new Font(regular, 9, Font.NORMAL, Color.GRAY), strong = new Font(bold, 10);

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            Document doc = new Document(PageSize.A4, 48, 48, 56, 56);
            PdfWriter.getInstance(doc, out);
            doc.open();

            doc.add(new Paragraph("HÓA ĐƠN / INVOICE", h1));
            doc.add(new Paragraph(invoiceNumber(m), strong));
            doc.add(new Paragraph(" "));

            PdfPTable parties = new PdfPTable(2);
            parties.setWidthPercentage(100);
            parties.addCell(party("Bên bán", SELLER, null, h2, body));
            parties.addCell(party("Bên mua", client.getName(),
                    join(client.getTaxCode() == null ? null : "MST: " + client.getTaxCode(),
                            client.getAddress(), client.getContactPerson(), client.getEmail()), h2, body));
            doc.add(parties);
            doc.add(new Paragraph(" "));

            PdfPTable lines = new PdfPTable(new float[]{4, 2, 2});
            lines.setWidthPercentage(100);
            for (String head : new String[]{"Diễn giải", "Hạn thanh toán", "Thành tiền (VND)"}) {
                PdfPCell c = new PdfPCell(new Phrase(head, strong));
                c.setBackgroundColor(new Color(240, 240, 240));
                c.setPadding(6);
                lines.addCell(c);
            }
            lines.addCell(cell(contract.getName() + " — " + m.getName() + " (dự án "
                    + contract.getProject().getProjectKey() + ")", body, Element.ALIGN_LEFT));
            lines.addCell(cell(m.getDueDate() == null ? "-" : m.getDueDate().format(DATE), body, Element.ALIGN_LEFT));
            lines.addCell(cell(vnd(m.getAmount()), body, Element.ALIGN_RIGHT));
            PdfPCell total = new PdfPCell(new Phrase("Tổng cộng", strong));
            total.setColspan(2);
            total.setHorizontalAlignment(Element.ALIGN_RIGHT);
            total.setPadding(6);
            lines.addCell(total);
            PdfPCell totalValue = new PdfPCell(new Phrase(vnd(m.getAmount()), strong));
            totalValue.setHorizontalAlignment(Element.ALIGN_RIGHT);
            totalValue.setPadding(6);
            lines.addCell(totalValue);
            doc.add(lines);

            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("Trạng thái: " + statusLabel(m.getStatus()), body));
            doc.add(new Paragraph("Chứng từ được tạo tự động từ hệ thống quản lý dự án; số tiền theo milestone của hợp đồng trọn gói.", muted));
            doc.close();
            return out.toByteArray();
        } catch (DocumentException | IOException e) {
            throw new IllegalStateException("Không thể tạo hóa đơn PDF.", e);
        }
    }

    private static BaseFont font(String path) throws IOException, DocumentException {
        try (InputStream in = new ClassPathResource(path).getInputStream()) {
            return BaseFont.createFont(path, BaseFont.IDENTITY_H, BaseFont.EMBEDDED, true, in.readAllBytes(), null);
        }
    }

    private static PdfPCell party(String title, String name, String details, Font h, Font body) {
        PdfPCell c = new PdfPCell();
        c.setBorder(0);
        c.addElement(new Paragraph(title, h));
        c.addElement(new Paragraph(name, body));
        if (details != null) c.addElement(new Paragraph(details, body));
        return c;
    }

    private static PdfPCell cell(String text, Font f, int align) {
        PdfPCell c = new PdfPCell(new Phrase(text, f));
        c.setHorizontalAlignment(align);
        c.setPadding(6);
        return c;
    }

    private static String join(String... parts) {
        StringBuilder sb = new StringBuilder();
        for (String p : parts) {
            if (p == null || p.isBlank()) continue;
            if (sb.length() > 0) sb.append('\n');
            sb.append(p);
        }
        return sb.length() == 0 ? null : sb.toString();
    }

    static String vnd(BigDecimal amount) {
        return NumberFormat.getIntegerInstance(Locale.forLanguageTag("vi-VN")).format(amount);
    }

    private static String statusLabel(String status) {
        return switch (status) {
            case "PLANNED" -> "Dự kiến";
            case "INVOICED" -> "Đã xuất hóa đơn";
            case "PAID" -> "Đã thanh toán";
            default -> status;
        };
    }
}
