package com.hdung7903.erp.modules.issue.controller;

import com.hdung7903.erp.modules.issue.service.IssueAttachmentService;
import com.hdung7903.erp.modules.issue.service.IssueService;
import com.hdung7903.erp.modules.project.service.ProjectAccessService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import com.hdung7903.erp.shared.websocket.RealtimeBroadcaster;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class IssueControllerAttachmentAuthzTest {

    IssueService issueService = mock(IssueService.class);
    ProjectAccessService access = mock(ProjectAccessService.class);
    IssueAttachmentService attachments = mock(IssueAttachmentService.class);
    IssueController controller =
            new IssueController(issueService, mock(RealtimeBroadcaster.class), access, attachments);
    CustomUserDetails user = mock(CustomUserDetails.class);
    UUID issueId = UUID.randomUUID();
    UUID attachmentId = UUID.randomUUID();
    UUID projectId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        when(issueService.projectIdOf(issueId)).thenReturn(projectId);
        when(attachments.projectIdOf(attachmentId)).thenReturn(projectId);
        doThrow(new AccessDeniedException("no")).when(access).assertCanAccess(projectId, user);
    }

    @Test
    void nonMemberCannotListUploadDownloadOrDelete() {
        MockMultipartFile f = new MockMultipartFile("file", "a.txt", "text/plain", "x".getBytes());
        assertThatThrownBy(() -> controller.listAttachments(issueId, user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> controller.uploadAttachment(issueId, f, user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> controller.downloadAttachment(attachmentId, user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> controller.deleteAttachment(attachmentId, user)).isInstanceOf(AccessDeniedException.class);
        verify(attachments, never()).list(any());
        verify(attachments, never()).upload(any(), any(), any());
        verify(attachments, never()).load(any());
        verify(attachments, never()).delete(any(), any(), anyBoolean());
    }

    @Test
    void memberCanList() {
        doNothing().when(access).assertCanAccess(projectId, user);
        controller.listAttachments(issueId, user);
        verify(attachments).list(issueId);
    }
}
