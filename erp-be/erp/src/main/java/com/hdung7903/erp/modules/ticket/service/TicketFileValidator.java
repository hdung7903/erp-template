package com.hdung7903.erp.modules.ticket.service;

import java.util.Arrays;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

/** Content sniffing (magic bytes) and a per-user upload quota for ticket attachments. */
public final class TicketFileValidator {

    public static final int MAX_UPLOADS_PER_HOUR = 20;
    private static final long WINDOW_MS = 3_600_000L;

    private static final byte[] OLE = {(byte) 0xD0, (byte) 0xCF, 0x11, (byte) 0xE0};
    private static final byte[] ZIP = {'P', 'K', 3, 4};
    private static final Map<String, byte[][]> MAGIC = Map.ofEntries(
            Map.entry(".jpg", new byte[][]{{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF}}),
            Map.entry(".jpeg", new byte[][]{{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF}}),
            Map.entry(".png", new byte[][]{{(byte) 0x89, 'P', 'N', 'G'}}),
            Map.entry(".gif", new byte[][]{{'G', 'I', 'F', '8'}}),
            Map.entry(".pdf", new byte[][]{{'%', 'P', 'D', 'F'}}),
            Map.entry(".doc", new byte[][]{OLE}),
            Map.entry(".xls", new byte[][]{OLE}),
            Map.entry(".docx", new byte[][]{ZIP}),
            Map.entry(".xlsx", new byte[][]{ZIP}),
            Map.entry(".zip", new byte[][]{ZIP}),
            Map.entry(".rar", new byte[][]{{'R', 'a', 'r', '!'}}),
            Map.entry(".7z", new byte[][]{{'7', 'z', (byte) 0xBC, (byte) 0xAF, 0x27, 0x1C}}));

    private static final Map<UUID, ConcurrentLinkedDeque<Long>> UPLOADS = new ConcurrentHashMap<>();

    private TicketFileValidator() {}

    /** @param head the first bytes of the file (up to 512) */
    public static boolean contentMatchesExtension(String extension, byte[] head) {
        if (".txt".equals(extension)) {
            for (byte b : head) if (b == 0) return false;
            return true;
        }
        byte[][] signatures = MAGIC.get(extension);
        if (signatures == null) return false;
        for (byte[] sig : signatures) {
            if (head.length >= sig.length && Arrays.equals(Arrays.copyOf(head, sig.length), sig)) return true;
        }
        return false;
    }

    /** Records an upload attempt; false once the user exceeded the hourly quota. */
    public static boolean tryAcquire(UUID userId) {
        long now = System.currentTimeMillis();
        ConcurrentLinkedDeque<Long> q = UPLOADS.computeIfAbsent(userId, k -> new ConcurrentLinkedDeque<>());
        synchronized (q) {
            while (!q.isEmpty() && now - q.peekFirst() > WINDOW_MS) q.pollFirst();
            if (q.size() >= MAX_UPLOADS_PER_HOUR) return false;
            q.addLast(now);
            return true;
        }
    }
}
