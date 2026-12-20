package com.hdung7903.erp.modules.ticket.controller;

import com.hdung7903.erp.modules.ticket.dto.*;
import com.hdung7903.erp.modules.ticket.service.TicketFileValidator;
import com.hdung7903.erp.modules.ticket.service.TicketService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;

@RestController
@RequestMapping("/api/v1/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final TicketService ticketService;
    private final com.hdung7903.erp.modules.project.service.ProjectAccessService access;

    @PostMapping
    public ResponseEntity<TicketDto> createTicket(
            @RequestBody CreateTicketRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        TicketDto created = ticketService.createTicket(request, userDetails.getUser());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<Page<TicketDto>> getTickets(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<TicketDto> tickets = ticketService.getTickets(status, category, userDetails.getUser(), pageable);
        return ResponseEntity.ok(tickets);
    }

    @GetMapping("/{id}")
    public ResponseEntity<TicketDto> getTicketDetail(@PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        TicketDto ticket = ticketService.getTicketDetail(id, userDetails.getUser());
        return ResponseEntity.ok(ticket);
    }

    /** Body: {@code {"projectId": "...", "issueType": "TASK"}} */
    @PostMapping("/{id}/convert-to-issue")
    @org.springframework.security.access.prepost.PreAuthorize("hasAuthority('ISSUE_CREATE')")
    public ResponseEntity<TicketDto> convertToIssue(
            @PathVariable UUID id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        String projectId = body.get("projectId");
        if (projectId == null) throw new IllegalArgumentException("Cần chọn dự án đích.");
        UUID pid = UUID.fromString(projectId);
        access.assertCanAccess(pid, userDetails);
        return ResponseEntity.ok(ticketService.convertToIssue(id, pid, body.get("issueType"), userDetails.getUser()));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<TicketDto> updateTicketStatus(
            @PathVariable UUID id,
            @RequestBody UpdateTicketStatusRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        TicketDto updated = ticketService.updateTicketStatus(id, request, userDetails.getUser());
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<TicketCommentDto> addComment(
            @PathVariable UUID id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        String content = body.get("content");
        TicketCommentDto comment = ticketService.addComment(id, content, userDetails.getUser());
        return ResponseEntity.ok(comment);
    }

    private final Path fileStorageLocation = Paths.get("uploads").toAbsolutePath().normalize();

    @PostMapping("/upload")
    public ResponseEntity<Map<String, String>> uploadFile(@RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        if (!TicketFileValidator.tryAcquire(userDetails.getUser().getId())) {
            throw new IllegalArgumentException("Bạn tải lên quá nhiều tệp. Vui lòng thử lại sau.");
        }
        if (file.isEmpty()) {
            throw new IllegalArgumentException("Tệp tin tải lên không được để trống.");
        }

        // 1. Giới hạn dung lượng: 10MB
        long maxSizeBytes = 10 * 1024 * 1024; // 10MB
        if (file.getSize() > maxSizeBytes) {
            throw new IllegalArgumentException("Kích thước tệp tin vượt quá giới hạn cho phép (tối đa 10MB).");
        }

        // 2. Giới hạn loại file
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || !originalFilename.contains(".")) {
            throw new IllegalArgumentException("Tên tệp tin không hợp lệ.");
        }
        String extension = originalFilename.substring(originalFilename.lastIndexOf(".")).toLowerCase();
        List<String> allowedExtensions = List.of(
            ".jpg", ".jpeg", ".png", ".gif", ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".zip", ".rar", ".7z", ".txt"
        );
        if (!allowedExtensions.contains(extension)) {
            throw new IllegalArgumentException("Định dạng tệp tin không được hỗ trợ. Chỉ cho phép: .jpg, .jpeg, .png, .gif, .pdf, .doc, .docx, .xls, .xlsx, .zip, .rar, .7z, .txt");
        }

        try {
            byte[] head = file.getInputStream().readNBytes(512);
            if (!TicketFileValidator.contentMatchesExtension(extension, head)) {
                throw new IllegalArgumentException("Nội dung tệp không khớp với định dạng " + extension + ".");
            }
            // Tạo thư mục nếu chưa tồn tại
            Files.createDirectories(this.fileStorageLocation);

            // Tạo tên file ngẫu nhiên để tránh trùng lặp và bảo mật
            String savedFileName = UUID.randomUUID().toString() + extension;
            Path targetLocation = this.fileStorageLocation.resolve(savedFileName);
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = "/api/v1/tickets/files/" + savedFileName;

            return ResponseEntity.ok(Map.of(
                "fileUrl", fileUrl,
                "fileName", originalFilename
            ));
        } catch (IOException ex) {
            throw new RuntimeException("Không thể lưu trữ tệp tin. Vui lòng thử lại sau.", ex);
        }
    }

    @GetMapping("/files/{fileName:.+}")
    public ResponseEntity<Resource> downloadFile(@PathVariable String fileName) {
        try {
            Path filePath = this.fileStorageLocation.resolve(fileName).normalize();
            if (!filePath.startsWith(this.fileStorageLocation)) {
                return ResponseEntity.badRequest().build();
            }
            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists()) {
                return ResponseEntity.notFound().build();
            }

            // Xác định mime type
            String contentType = Files.probeContentType(filePath);
            if (contentType == null) {
                contentType = "application/octet-stream";
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header("X-Content-Type-Options", "nosniff")
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + resource.getFilename() + "\"")
                    .body(resource);
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
}
