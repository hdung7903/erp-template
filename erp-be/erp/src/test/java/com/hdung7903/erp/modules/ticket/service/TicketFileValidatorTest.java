package com.hdung7903.erp.modules.ticket.service;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class TicketFileValidatorTest {

    @Test
    void magicBytesMustMatchExtension() {
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 13, 10};
        assertTrue(TicketFileValidator.contentMatchesExtension(".png", png));
        assertFalse(TicketFileValidator.contentMatchesExtension(".pdf", png));
        assertFalse(TicketFileValidator.contentMatchesExtension(".png", "<script>".getBytes()));
        assertTrue(TicketFileValidator.contentMatchesExtension(".txt", "hello".getBytes()));
        assertFalse(TicketFileValidator.contentMatchesExtension(".txt", new byte[]{1, 0, 2}));
        assertFalse(TicketFileValidator.contentMatchesExtension(".exe", "MZ".getBytes()));
    }

    @Test
    void uploadQuotaIsEnforcedPerUser() {
        UUID u = UUID.randomUUID();
        for (int i = 0; i < TicketFileValidator.MAX_UPLOADS_PER_HOUR; i++) assertTrue(TicketFileValidator.tryAcquire(u));
        assertFalse(TicketFileValidator.tryAcquire(u));
        assertTrue(TicketFileValidator.tryAcquire(UUID.randomUUID()));
    }
}
