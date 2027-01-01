package com.hdung7903.erp.modules.project.controller;

import com.hdung7903.erp.modules.project.service.ProjectAccessService;
import com.hdung7903.erp.modules.project.service.SprintReportService;
import com.hdung7903.erp.modules.project.service.SprintService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import com.hdung7903.erp.shared.websocket.RealtimeBroadcaster;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

class SprintControllerBurndownAuthzTest {

    private final SprintReportService reports = mock(SprintReportService.class);
    private final ProjectAccessService access = mock(ProjectAccessService.class);
    private final SprintController controller =
            new SprintController(reports, mock(SprintService.class), mock(RealtimeBroadcaster.class), access);

    @Test
    void burndown_nonMemberIsDenied() {
        UUID sprintId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        CustomUserDetails user = mock(CustomUserDetails.class);
        when(reports.projectIdOfSprint(sprintId)).thenReturn(projectId);
        doThrow(new AccessDeniedException("no")).when(access).assertCanAccess(projectId, user);

        assertThatThrownBy(() -> controller.getBurndown(sprintId, user)).isInstanceOf(AccessDeniedException.class);
        verify(reports, never()).getBurndown(sprintId);
    }

    @Test
    void burndown_memberIsAllowed() {
        UUID sprintId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        CustomUserDetails user = mock(CustomUserDetails.class);
        when(reports.projectIdOfSprint(sprintId)).thenReturn(projectId);
        controller.getBurndown(sprintId, user);
        verify(reports).getBurndown(sprintId);
    }

    @Test
    void createStartComplete_nonMemberIsDenied() {
        SprintService sprints = mock(SprintService.class);
        SprintController c = new SprintController(reports, sprints, mock(RealtimeBroadcaster.class), access);
        UUID projectId = UUID.randomUUID();
        UUID sprintId = UUID.randomUUID();
        CustomUserDetails user = mock(CustomUserDetails.class);
        when(sprints.projectIdOf(sprintId)).thenReturn(projectId);
        doThrow(new AccessDeniedException("no")).when(access).assertCanAccess(projectId, user);

        assertThatThrownBy(() -> c.createSprint(projectId, null, user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> c.startSprint(sprintId, user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> c.completeSprint(sprintId, user, null)).isInstanceOf(AccessDeniedException.class);
        verify(sprints, never()).startSprint(any());
        verify(sprints, never()).completeSprint(any(), any());
    }

    @Test
    void updateDeleteReport_nonMemberIsDenied() {
        SprintService sprints = mock(SprintService.class);
        SprintController c = new SprintController(reports, sprints, mock(RealtimeBroadcaster.class), access);
        UUID projectId = UUID.randomUUID();
        UUID sprintId = UUID.randomUUID();
        CustomUserDetails user = mock(CustomUserDetails.class);
        when(sprints.projectIdOf(sprintId)).thenReturn(projectId);
        when(reports.projectIdOfSprint(sprintId)).thenReturn(projectId);
        doThrow(new AccessDeniedException("no")).when(access).assertCanAccess(projectId, user);

        assertThatThrownBy(() -> c.updateSprint(sprintId, null, user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> c.deleteSprint(sprintId, user)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> c.getSprintReport(sprintId, user)).isInstanceOf(AccessDeniedException.class);
        verify(sprints, never()).updateSprint(any(), any());
        verify(sprints, never()).deleteSprint(any(), any());
        verify(reports, never()).getSprintReport(any());
    }
}
