package com.hdung7903.erp.modules.epic;

import com.hdung7903.erp.modules.epic.controller.EpicController;
import com.hdung7903.erp.modules.epic.dto.CreateEpicRequest;
import com.hdung7903.erp.modules.epic.dto.UpdateEpicRequest;
import com.hdung7903.erp.modules.epic.service.EpicService;
import com.hdung7903.erp.modules.project.service.ProjectAccessService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import com.hdung7903.erp.shared.websocket.RealtimeBroadcaster;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;

import java.lang.reflect.Method;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class EpicControllerAuthzTest {

    EpicService service = mock(EpicService.class);
    ProjectAccessService access = mock(ProjectAccessService.class);
    EpicController controller = new EpicController(service, access, mock(RealtimeBroadcaster.class));
    CustomUserDetails user = mock(CustomUserDetails.class);
    UUID projectId = UUID.randomUUID();
    UUID epicId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        when(service.projectIdOf(epicId)).thenReturn(projectId);
        doThrow(new AccessDeniedException("no")).when(access).assertCanAccess(projectId, user);
    }

    @Test
    void nonMemberCannotReadOrMutate() {
        assertThatThrownBy(() -> controller.list(projectId, user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> controller.create(projectId, new CreateEpicRequest(), user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> controller.get(epicId, user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> controller.update(epicId, new UpdateEpicRequest(), user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> controller.delete(epicId, user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> controller.assignIssues(epicId, List.of(UUID.randomUUID()), user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> controller.unassignIssue(epicId, UUID.randomUUID(), user)).isInstanceOf(AccessDeniedException.class);
        verify(service, never()).list(any());
        verify(service, never()).create(any(), any(), any());
        verify(service, never()).update(any(), any(), any());
        verify(service, never()).delete(any(), any());
        verify(service, never()).assignIssues(any(), any(), any());
        verify(service, never()).unassignIssue(any(), any(), any());
    }

    @Test
    void memberCanList() {
        doNothing().when(access).assertCanAccess(projectId, user);
        controller.list(projectId, user);
        verify(service).list(projectId);
    }

    @Test
    void mutationsRequireEpicManageAuthority() {
        for (Method m : EpicController.class.getDeclaredMethods()) {
            String n = m.getName();
            if (List.of("create", "update", "delete", "assignIssues", "unassignIssue").contains(n)) {
                PreAuthorize pa = m.getAnnotation(PreAuthorize.class);
                assertThat(pa).as(n).isNotNull();
                assertThat(pa.value()).contains("EPIC_MANAGE");
            }
        }
    }
}
