package com.hdung7903.erp.modules.issue.service;

import com.hdung7903.erp.modules.issue.dto.IssueAttachmentDto;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.entity.IssueAttachment;
import com.hdung7903.erp.modules.issue.repository.IssueAttachmentRepository;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.user.entity.User;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

/** Stores issue attachments under {@code <uploads>/issues/}; callers must check project access first. */
@Service
public class IssueAttachmentService {

    public static final long MAX_SIZE_BYTES = 10L * 1024 * 1024;
    static final List<String> ALLOWED_EXTENSIONS = List.of(
            ".jpg", ".jpeg", ".png", ".gif", ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".zip", ".rar", ".7z", ".txt");

    private final IssueAttachmentRepository attachmentRepository;
    private final IssueRepository issueRepository;
    private final Path storageDir;

    @Autowired
    public IssueAttachmentService(IssueAttachmentRepository attachmentRepository, IssueRepository issueRepository,
                                  @Value("${app.upload-dir:uploads}") String uploadDir) {
        this.attachmentRepository = attachmentRepository;
        this.issueRepository = issueRepository;
        this.storageDir = Paths.get(uploadDir).resolve("issues").toAbsolutePath().normalize();
    }

    @Transactional
    public IssueAttachmentDto upload(UUID issueId, MultipartFile file, User uploader) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Tệp tin tải lên không được để trống.");
        }
        if (file.getSize() > MAX_SIZE_BYTES) {
            throw new IllegalArgumentException("Kích thước tệp tin vượt quá giới hạn cho phép (tối đa 10MB).");
        }
        String original = sanitizeName(file.getOriginalFilename());
        int dot = original.lastIndexOf('.');
        String ext = dot < 0 ? "" : original.substring(dot).toLowerCase();
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new IllegalArgumentException("Định dạng tệp tin không được hỗ trợ. Chỉ cho phép: "
                    + String.join(", ", ALLOWED_EXTENSIONS));
        }
        Issue issue = issueRepository.findById(issueId)
                .orElseThrow(() -> new NoSuchElementException("Công việc không tồn tại."));

        String storedName = UUID.randomUUID() + ext;
        try {
            Files.createDirectories(storageDir);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, resolveSafe(storedName), StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            throw new IllegalStateException("Không thể lưu trữ tệp tin. Vui lòng thử lại sau.", ex);
        }
        IssueAttachment saved = attachmentRepository.save(IssueAttachment.builder()
                .issue(issue)
                .uploader(uploader)
                .originalName(original)
                .storedName(storedName)
                .contentType(file.getContentType())
                .sizeBytes(file.getSize())
                .build());
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public List<IssueAttachmentDto> list(UUID issueId) {
        return attachmentRepository.findByIssueIdOrderByCreatedAtAsc(issueId).stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public UUID projectIdOf(UUID attachmentId) {
        return find(attachmentId).getIssue().getProject().getId();
    }

    @Transactional(readOnly = true)
    public IssueAttachmentDto get(UUID attachmentId) {
        return toDto(find(attachmentId));
    }

    @Transactional(readOnly = true)
    public Resource load(UUID attachmentId) {
        Path p = resolveSafe(find(attachmentId).getStoredName());
        if (!Files.isRegularFile(p)) throw new NoSuchElementException("Tệp đính kèm không còn tồn tại.");
        return new PathResource(p);
    }

    /** Uploader, or a user allowed to manage projects, may delete. */
    @Transactional
    public void delete(UUID attachmentId, User currentUser, boolean canEditProject) {
        IssueAttachment a = find(attachmentId);
        if (!canEditProject && !a.getUploader().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("Chỉ người tải lên hoặc quản lý dự án mới được xóa tệp đính kèm này.");
        }
        attachmentRepository.delete(a);
        try {
            Files.deleteIfExists(resolveSafe(a.getStoredName()));
        } catch (IOException ignored) {
            // DB row is gone; an orphan file is harmless.
        }
    }

    private IssueAttachment find(UUID id) {
        return attachmentRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Tệp đính kèm không tồn tại."));
    }

    /** Resolves a stored name inside the storage dir, rejecting any path traversal. */
    Path resolveSafe(String storedName) {
        Path p = storageDir.resolve(storedName).normalize();
        if (!p.startsWith(storageDir) || p.equals(storageDir)) {
            throw new IllegalArgumentException("Đường dẫn tệp không hợp lệ.");
        }
        return p;
    }

    private static String sanitizeName(String name) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("Tên tệp tin không hợp lệ.");
        String base = name.replace('\\', '/');
        base = base.substring(base.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}\"]", "").trim();
        if (base.isEmpty() || !base.contains(".")) throw new IllegalArgumentException("Tên tệp tin không hợp lệ.");
        return base.length() > 255 ? base.substring(base.length() - 255) : base;
    }

    private IssueAttachmentDto toDto(IssueAttachment a) {
        return IssueAttachmentDto.builder()
                .id(a.getId())
                .issueId(a.getIssue().getId())
                .fileName(a.getOriginalName())
                .contentType(a.getContentType())
                .sizeBytes(a.getSizeBytes())
                .uploaderId(a.getUploader().getId())
                .uploaderName(a.getUploader().getFullName())
                .createdAt(a.getCreatedAt())
                .build();
    }
}
