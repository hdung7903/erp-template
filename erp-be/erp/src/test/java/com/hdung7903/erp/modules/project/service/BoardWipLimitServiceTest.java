package com.hdung7903.erp.modules.project.service;

import com.hdung7903.erp.modules.project.dto.BoardWipLimitsDto;
import com.hdung7903.erp.modules.project.dto.UpdateWipLimitsRequest;
import com.hdung7903.erp.modules.project.dto.WipLimitDto;
import com.hdung7903.erp.modules.project.entity.BoardWipLimit;
import com.hdung7903.erp.modules.project.entity.ProjectMember;
import com.hdung7903.erp.modules.project.repository.BoardWipLimitRepository;
import com.hdung7903.erp.modules.project.repository.ProjectMemberRepository;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.shared.audit.AuditLogService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class BoardWipLimitServiceTest {

    private final BoardWipLimitRepository limits = mock(BoardWipLimitRepository.class);
    private final ProjectRepository projects = mock(ProjectRepository.class);
    private final ProjectMemberRepository members = mock(ProjectMemberRepository.class);
    private final ProjectAccessService access = mock(ProjectAccessService.class);
    private final AuditLogService audit = mock(AuditLogService.class);
    private final BoardWipLimitService service =
            new BoardWipLimitService(limits, projects, members, access, audit);

    private final UUID projectId = UUID.randomUUID();
    private final UUID userId = UUID.randomUUID();
    private CustomUserDetails user;

    @BeforeEach
    void setUp() {
        User u = new User();
        u.setId(userId);
        u.setEmail("u@x.com");
        user = mock(CustomUserDetails.class);
        when(user.getUser()).thenReturn(u);
        when(projects.existsById(projectId)).thenReturn(true);
    }

    private void role(String role) {
        when(members.findByProjectIdAndUserId(projectId, userId))
                .thenReturn(Optional.of(ProjectMember.builder().projectRole(role).build()));
    }

    private static UpdateWipLimitsRequest req(WipLimitDto... l) {
        return new UpdateWipLimitsRequest(List.of(l));
    }

    @Test
    void get_nonMemberDenied() {
        doThrow(new AccessDeniedException("no")).when(access).assertCanAccess(projectId, user);
        assertThatThrownBy(() -> service.get(projectId, user)).isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void get_memberReadsButCannotEdit() {
        role("DEVELOPER");
        when(limits.findByProjectId(projectId)).thenReturn(List.of(
                BoardWipLimit.builder().projectId(projectId).status("IN_REVIEW").wipLimit(2).build(),
                BoardWipLimit.builder().projectId(projectId).status("TODO").wipLimit(9).build()));
        BoardWipLimitsDto dto = service.get(projectId, user);
        assertThat(dto.isCanEdit()).isFalse();
        assertThat(dto.getLimits()).extracting(WipLimitDto::getStatus).containsExactly("TODO", "IN_REVIEW");
    }

    @Test
    void replace_plainMemberDenied() {
        role("DEVELOPER");
        assertThatThrownBy(() -> service.replace(projectId, req(new WipLimitDto("TODO", 3)), user))
                .isInstanceOf(AccessDeniedException.class);
        verify(limits, never()).saveAll(any());
        verifyNoInteractions(audit);
    }

    @Test
    void replace_nonMemberDenied() {
        doThrow(new AccessDeniedException("no")).when(access).assertCanAccess(projectId, user);
        assertThatThrownBy(() -> service.replace(projectId, req(), user)).isInstanceOf(AccessDeniedException.class);
        verify(limits, never()).saveAll(any());
    }

    @Test
    void replace_leadInsertsUpdatesDeletesAndAudits() {
        role("SCRUM_MASTER");
        BoardWipLimit inProgress = BoardWipLimit.builder().projectId(projectId).status("IN_PROGRESS").wipLimit(5).build();
        BoardWipLimit review = BoardWipLimit.builder().projectId(projectId).status("IN_REVIEW").wipLimit(2).build();
        when(limits.findByProjectId(projectId)).thenReturn(List.of(inProgress, review));

        BoardWipLimitsDto out = service.replace(projectId, req(
                new WipLimitDto("TODO", 10), new WipLimitDto("IN_PROGRESS", 3), new WipLimitDto("IN_REVIEW", null)), user);

        assertThat(out.isCanEdit()).isTrue();
        assertThat(inProgress.getWipLimit()).isEqualTo(3);
        verify(limits).deleteAll(List.of(review));
        var cap = org.mockito.ArgumentCaptor.forClass(List.class);
        verify(limits).saveAll(cap.capture());
        @SuppressWarnings("unchecked") List<BoardWipLimit> saved = new ArrayList<>(cap.getValue());
        assertThat(saved).extracting(BoardWipLimit::getStatus).containsExactly("TODO", "IN_PROGRESS");
        verify(audit).saveLog(eq(userId), eq("u@x.com"), eq("UPDATE_WIP_LIMITS"), eq("Project"), eq(projectId), any());
    }

    @Test
    void replace_globalEditorAllowedWithoutMembership() {
        when(access.hasGlobalAccess(user)).thenReturn(true);
        service.replace(projectId, req(new WipLimitDto("DONE", 4)), user);
        verify(limits).saveAll(any());
    }

    @Test
    void replace_rejectsUnknownAndDuplicateStatus() {
        when(access.hasGlobalAccess(user)).thenReturn(true);
        assertThatThrownBy(() -> service.replace(projectId, req(new WipLimitDto("BACKLOG", 1)), user))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.replace(projectId,
                req(new WipLimitDto("TODO", 1), new WipLimitDto("TODO", 2)), user))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
