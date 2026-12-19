package com.hdung7903.erp.modules.billing.service;

import com.hdung7903.erp.modules.billing.entity.Client;
import com.hdung7903.erp.modules.billing.entity.ClientContract;
import com.hdung7903.erp.modules.billing.entity.ContractMilestone;
import com.hdung7903.erp.modules.project.entity.Project;
import com.lowagie.text.pdf.PdfReader;
import com.lowagie.text.pdf.parser.PdfTextExtractor;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class InvoicePdfServiceTest {

    private ContractMilestone milestone() {
        Project project = Project.builder().projectKey("HDW").name("Cổng thông tin").build();
        Client client = Client.builder().name("Công ty TNHH Đại Việt").taxCode("0312345678")
                .address("12 Nguyễn Huệ, Quận 1").build();
        ClientContract contract = ClientContract.builder().client(client).project(project)
                .name("Hợp đồng phát triển cổng thông tin").contractType(ClientContract.FIXED_PRICE).build();
        return ContractMilestone.builder().id(UUID.fromString("abcdef12-0000-0000-0000-000000000000"))
                .contract(contract).name("Nghiệm thu giai đoạn 1").amount(new BigDecimal("150000000"))
                .dueDate(LocalDate.of(2026, 12, 31)).status("INVOICED").build();
    }

    @Test
    void rendersVietnameseInvoiceWithAmountAndParties() throws Exception {
        byte[] pdf = InvoicePdfService.render(milestone());

        assertTrue(new String(pdf, 0, 5).startsWith("%PDF"));
        PdfReader reader = new PdfReader(pdf);
        String text = new PdfTextExtractor(reader).getTextFromPage(1);
        assertTrue(text.contains("INV-HDW-ABCDEF12"), text);
        assertTrue(text.contains("Công ty TNHH Đại Việt"), text);
        assertTrue(text.contains("MST: 0312345678"), text);
        assertTrue(text.contains("150.000.000"), text);
        assertTrue(text.contains("Đã xuất hóa đơn"), text);
        assertTrue(text.contains("31/12/2026"), text);
    }

    @Test
    void invoiceNumberIsStable() {
        assertEquals("INV-HDW-ABCDEF12", InvoicePdfService.invoiceNumber(milestone()));
    }
}
