package com.hdung7903.erp.modules.worklog.controller;

import com.hdung7903.erp.modules.project.service.ProjectAccessService;
import com.hdung7903.erp.modules.worklog.service.TimesheetExcelService;
import com.hdung7903.erp.modules.worklog.service.WorkLogService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.Mockito.*;

class WorkLogControllerAuthzTest {

    private final WorkLogService workLogService = mock(WorkLogService.class);
    private final ProjectAccessService access = mock(ProjectAccessService.class);
    private final WorkLogController controller =
            new WorkLogController(workLogService, mock(TimesheetExcelService.class), access);

    private CustomUserDetails principal(String... authorities) {
        CustomUserDetails p = mock(CustomUserDetails.class);
        User u = User.builder().id(UUID.randomUUID()).build();
        when(p.getUser()).thenReturn(u);
        doReturn(List.of(authorities).stream().map(SimpleGrantedAuthority::new).toList()).when(p).getAuthorities();
        return p;
    }

    @Test
    void delete_nonMemberIsDenied_evenWithViewAll() {
        UUID id = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        CustomUserDetails p = principal("TIMESHEET_VIEW_ALL");
        when(workLogService.projectIdOfWorkLog(id)).thenReturn(projectId);
        doThrow(new AccessDeniedException("no")).when(access).assertCanAccess(projectId, p);

        assertThatThrownBy(() -> controller.deleteWorkLog(id, p)).isInstanceOf(AccessDeniedException.class);
        verify(workLogService, never()).deleteWorkLog(any(), any(), anyBoolean());
    }

    @Test
    void delete_viewAllDoesNotGrantManageAll() {
        UUID id = UUID.randomUUID();
        CustomUserDetails p = principal("TIMESHEET_VIEW_ALL");
        controller.deleteWorkLog(id, p);
        verify(workLogService).deleteWorkLog(id, p.getUser(), false);
    }

    @Test
    void delete_manageAllPermissionGrantsCanManageAll() {
        UUID id = UUID.randomUUID();
        CustomUserDetails p = principal("WORKLOG_MANAGE_ALL");
        controller.deleteWorkLog(id, p);
        verify(workLogService).deleteWorkLog(id, p.getUser(), true);
    }
}
