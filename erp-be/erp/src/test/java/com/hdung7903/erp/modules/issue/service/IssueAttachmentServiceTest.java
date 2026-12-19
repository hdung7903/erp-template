package com.hdung7903.erp.modules.issue.service;

import com.hdung7903.erp.modules.issue.dto.IssueAttachmentDto;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.entity.IssueAttachment;
import com.hdung7903.erp.modules.issue.repository.IssueAttachmentRepository;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.user.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class IssueAttachmentServiceTest {

    @TempDir Path tmp;
    IssueAttachmentRepository repo = mock(IssueAttachmentRepository.class);
    IssueRepository issues = mock(IssueRepository.class);
    IssueAttachmentService service;
    UUID issueId = UUID.randomUUID();
    User uploader = User.builder().id(UUID.randomUUID()).fullName("Up Loader").build();
    Issue issue;

    @BeforeEach
    void setUp() {
        service = new IssueAttachmentService(repo, issues, tmp.toString());
        Project p = new Project();
        p.setId(UUID.randomUUID());
        issue = new Issue();
        issue.setId(issueId);
        issue.setProject(p);
        when(issues.findById(issueId)).thenReturn(Optional.of(issue));
        when(repo.save(any(IssueAttachment.class))).thenAnswer(i -> {
            IssueAttachment a = i.getArgument(0);
            a.setId(UUID.randomUUID());
            return a;
        });
    }

    @Test
    void uploadStoresFileUnderIssuesDirWithRandomName() throws Exception {
        MockMultipartFile f = new MockMultipartFile("file", "../../etc/report.PDF", "application/pdf", "hello".getBytes());
        IssueAttachmentDto dto = service.upload(issueId, f, uploader);

        assertThat(dto.getFileName()).isEqualTo("report.PDF");
        assertThat(dto.getSizeBytes()).isEqualTo(5);
        try (var files = Files.list(tmp.resolve("issues"))) {
            assertThat(files).hasSize(1).allMatch(p -> p.getFileName().toString().endsWith(".pdf"));
        }
    }

    @Test
    void rejectsDisallowedTypeEmptyAndOversizedFiles() {
        assertThatThrownBy(() -> service.upload(issueId, new MockMultipartFile("file", "evil.exe", null, "x".getBytes()), uploader))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.upload(issueId, new MockMultipartFile("file", "a.txt", null, new byte[0]), uploader))
                .isInstanceOf(IllegalArgumentException.class);
        byte[] big = new byte[(int) IssueAttachmentService.MAX_SIZE_BYTES + 1];
        assertThatThrownBy(() -> service.upload(issueId, new MockMultipartFile("file", "a.txt", null, big), uploader))
                .isInstanceOf(IllegalArgumentException.class);
        verify(repo, never()).save(any());
    }

    @Test
    void resolveSafeRejectsTraversal() {
        assertThatThrownBy(() -> service.resolveSafe("../secret.txt")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.resolveSafe("..")).isInstanceOf(IllegalArgumentException.class);
        assertThat(service.resolveSafe("ok.txt").toString()).startsWith(tmp.resolve("issues").toString());
    }

    @Test
    void deleteAllowedForUploaderOrManagerOnly() throws Exception {
        IssueAttachment a = IssueAttachment.builder().id(UUID.randomUUID()).issue(issue).uploader(uploader)
                .originalName("a.txt").storedName("s.txt").sizeBytes(1).build();
        when(repo.findById(a.getId())).thenReturn(Optional.of(a));
        User other = User.builder().id(UUID.randomUUID()).build();

        assertThatThrownBy(() -> service.delete(a.getId(), other, false)).isInstanceOf(AccessDeniedException.class);
        verify(repo, never()).delete(any());

        service.delete(a.getId(), other, true);
        service.delete(a.getId(), uploader, false);
        verify(repo, times(2)).delete(a);
    }
}
