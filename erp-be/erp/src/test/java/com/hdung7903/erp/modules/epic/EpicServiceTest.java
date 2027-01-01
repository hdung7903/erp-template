package com.hdung7903.erp.modules.epic;

import com.hdung7903.erp.modules.epic.dto.CreateEpicRequest;
import com.hdung7903.erp.modules.epic.dto.EpicDto;
import com.hdung7903.erp.modules.epic.dto.UpdateEpicRequest;
import com.hdung7903.erp.modules.epic.entity.Epic;
import com.hdung7903.erp.modules.epic.repository.EpicRepository;
import com.hdung7903.erp.modules.epic.service.EpicService;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.notification.service.NotificationService;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.shared.audit.AuditLogService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EpicServiceTest {

    @Mock EpicRepository epicRepository;
    @Mock ProjectRepository projectRepository;
    @Mock IssueRepository issueRepository;
    @Mock NotificationService notificationService;
    @Mock AuditLogService auditLogService;
    @InjectMocks EpicService service;

    Project project;
    Project other;
    Epic epic;
    User actor;

    @BeforeEach
    void setUp() {
        project = Project.builder().id(UUID.randomUUID()).projectKey("HDW").name("P").build();
        other = Project.builder().id(UUID.randomUUID()).projectKey("OTH").name("O").build();
        epic = Epic.builder().id(UUID.randomUUID()).project(project).epicKey("HDW-E1").name("Auth").build();
        actor = new User();
        actor.setId(UUID.randomUUID());
        actor.setEmail("pm@x.com");
    }

    private Issue issue(Project p, User assignee) {
        return Issue.builder().id(UUID.randomUUID()).project(p).issueKey(p.getProjectKey() + "-1")
                .title("T").issueType("STORY").status("TODO").assignee(assignee).build();
    }

    @Test
    void createGeneratesSequentialKeyAndDefaultColour() {
        CreateEpicRequest req = new CreateEpicRequest();
        req.setName("  Payments ");
        when(projectRepository.findByIdForUpdate(project.getId())).thenReturn(Optional.of(project));
        when(epicRepository.findMaxEpicNumber(project.getId())).thenReturn(2);
        when(epicRepository.save(any(Epic.class))).thenAnswer(i -> i.getArgument(0));

        EpicDto dto = service.create(project.getId(), req, actor);

        assertEquals("HDW-E3", dto.getEpicKey());
        assertEquals("Payments", dto.getName());
        assertEquals("#7C3AED", dto.getColour());
        assertEquals("OPEN", dto.getStatus());
    }

    @Test
    void createRejectsBlankName() {
        CreateEpicRequest req = new CreateEpicRequest();
        req.setName("   ");
        when(projectRepository.findByIdForUpdate(project.getId())).thenReturn(Optional.of(project));
        assertThrows(IllegalArgumentException.class, () -> service.create(project.getId(), req, actor));
    }

    @Test
    void updateChangesOnlyProvidedFields() {
        UpdateEpicRequest req = new UpdateEpicRequest();
        req.setColour("#ff0000");
        req.setStatus("done");
        when(epicRepository.findById(epic.getId())).thenReturn(Optional.of(epic));
        when(epicRepository.save(epic)).thenReturn(epic);

        EpicDto dto = service.update(epic.getId(), req, actor);

        assertEquals("#FF0000", dto.getColour());
        assertEquals("DONE", dto.getStatus());
        assertEquals("Auth", dto.getName());
    }

    @Test
    void listComputesProgressFromAggregates() {
        when(epicRepository.findByProject(project.getId())).thenReturn(List.of(epic));
        when(epicRepository.progressByProject(project.getId()))
                .thenReturn(java.util.Collections.singletonList(new Object[]{epic.getId(), 4L, 1L, 13L, 5L}));

        EpicDto dto = service.list(project.getId()).get(0);

        assertEquals(4, dto.getIssueCount());
        assertEquals(1, dto.getDoneIssueCount());
        assertEquals(13, dto.getStoryPoints());
        assertEquals(5, dto.getDoneStoryPoints());
    }

    @Test
    void listReportsZeroProgressForEmptyEpic() {
        when(epicRepository.findByProject(project.getId())).thenReturn(List.of(epic));
        when(epicRepository.progressByProject(project.getId())).thenReturn(List.of());
        EpicDto dto = service.list(project.getId()).get(0);
        assertEquals(0, dto.getIssueCount());
        assertEquals(0, dto.getStoryPoints());
    }

    @Test
    void assignSetsEpicAuditsAndNotifiesOtherAssignee() {
        User assignee = new User();
        assignee.setId(UUID.randomUUID());
        Issue i = issue(project, assignee);
        when(epicRepository.findById(epic.getId())).thenReturn(Optional.of(epic));
        when(issueRepository.findById(i.getId())).thenReturn(Optional.of(i));

        service.assignIssues(epic.getId(), List.of(i.getId()), actor);

        assertSame(epic, i.getEpic());
        verify(issueRepository).save(i);
        verify(auditLogService).saveLog(eq(actor.getId()), eq("pm@x.com"), eq("UPDATE"), eq("Issue"), eq(i.getId()), any());
        verify(notificationService).createNotification(eq(assignee), any(), any(), eq("ISSUE"), eq(i.getId()));
    }

    @Test
    void assignDoesNotNotifyWhenActorIsTheAssignee() {
        Issue i = issue(project, actor);
        when(epicRepository.findById(epic.getId())).thenReturn(Optional.of(epic));
        when(issueRepository.findById(i.getId())).thenReturn(Optional.of(i));
        service.assignIssues(epic.getId(), List.of(i.getId()), actor);
        verifyNoInteractions(notificationService);
    }

    @Test
    void assignRejectsIssueFromAnotherProject() {
        Issue foreign = issue(other, null);
        when(epicRepository.findById(epic.getId())).thenReturn(Optional.of(epic));
        when(issueRepository.findById(foreign.getId())).thenReturn(Optional.of(foreign));

        assertThrows(IllegalArgumentException.class, () -> service.assignIssues(epic.getId(), List.of(foreign.getId()), actor));
        assertNull(foreign.getEpic());
        verify(issueRepository, never()).save(any());
    }

    @Test
    void assignRejectsEmptySelectionAndUnknownIssue() {
        when(epicRepository.findById(epic.getId())).thenReturn(Optional.of(epic));
        assertThrows(IllegalArgumentException.class, () -> service.assignIssues(epic.getId(), List.of(), actor));
        UUID missing = UUID.randomUUID();
        when(issueRepository.findById(missing)).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> service.assignIssues(epic.getId(), List.of(missing), actor));
    }

    @Test
    void unassignClearsEpicOnlyWhenLinked() {
        Issue i = issue(project, null);
        i.setEpic(epic);
        when(epicRepository.findById(epic.getId())).thenReturn(Optional.of(epic));
        when(issueRepository.findById(i.getId())).thenReturn(Optional.of(i));

        service.unassignIssue(epic.getId(), i.getId(), actor);

        assertNull(i.getEpic());
        verify(auditLogService).saveLog(any(), any(), eq("UPDATE"), eq("Issue"), eq(i.getId()), any());
    }

    @Test
    void unassignRejectsForeignProjectIssue() {
        Issue foreign = issue(other, null);
        when(epicRepository.findById(epic.getId())).thenReturn(Optional.of(epic));
        when(issueRepository.findById(foreign.getId())).thenReturn(Optional.of(foreign));
        assertThrows(IllegalArgumentException.class, () -> service.unassignIssue(epic.getId(), foreign.getId(), actor));
    }

    @Test
    void deleteDetachesIssuesThenRemoves_andAuditsTheDetachCount() {
        when(epicRepository.findById(epic.getId())).thenReturn(Optional.of(epic));
        when(epicRepository.detachIssues(epic.getId())).thenReturn(3);
        service.delete(epic.getId(), actor);
        var order = inOrder(epicRepository);
        order.verify(epicRepository).detachIssues(epic.getId());
        order.verify(epicRepository).delete(epic);
        verify(auditLogService).saveLog(eq(actor.getId()), eq(actor.getEmail()), eq("UPDATE"), eq("Epic"), eq(epic.getId()),
                org.mockito.ArgumentMatchers.contains("3 issue"));
    }

    @Test
    void unknownEpicIs404() {
        UUID id = UUID.randomUUID();
        when(epicRepository.findById(id)).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> service.projectIdOf(id));
    }
}
