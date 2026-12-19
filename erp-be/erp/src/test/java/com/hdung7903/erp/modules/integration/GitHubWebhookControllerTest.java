package com.hdung7903.erp.modules.integration;

import com.hdung7903.erp.modules.integration.controller.GitHubWebhookController;
import com.hdung7903.erp.modules.integration.service.GitHubWebhookService;
import com.hdung7903.erp.modules.project.service.ProjectAccessService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GitHubWebhookControllerTest {

    private final GitHubWebhookService service = mock(GitHubWebhookService.class);
    private final ProjectAccessService access = mock(ProjectAccessService.class);
    private final GitHubWebhookController controller = new GitHubWebhookController(service, access);
    private final CustomUserDetails principal = mock(CustomUserDetails.class);

    private UUID stubIssue() {
        UUID issueId = UUID.randomUUID();
        when(service.projectIdOfIssue(issueId)).thenReturn(UUID.randomUUID());
        return issueId;
    }

    @Test
    void linksDeniedForNonMember() {
        UUID issueId = stubIssue();
        doThrow(new AccessDeniedException("no")).when(access).assertCanAccess(any(), eq(principal));
        assertThrows(AccessDeniedException.class, () -> controller.links(issueId, principal));
        verify(service, never()).linksFor(any());
    }

    @Test
    void linksReturnedForMember() {
        UUID issueId = stubIssue();
        when(service.linksFor(issueId)).thenReturn(List.of());
        assertEquals(List.of(), controller.links(issueId, principal));
        verify(access).assertCanAccess(any(), eq(principal));
    }
}
