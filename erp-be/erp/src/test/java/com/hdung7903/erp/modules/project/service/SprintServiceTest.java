package com.hdung7903.erp.modules.project.service;

import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.dto.CompleteSprintRequest;
import com.hdung7903.erp.modules.project.dto.CreateSprintRequest;
import com.hdung7903.erp.modules.project.dto.SprintDto;
import com.hdung7903.erp.modules.project.dto.UpdateSprintRequest;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.project.entity.SprintIssueSnapshot;
import com.hdung7903.erp.modules.project.repository.SprintIssueSnapshotRepository;
import java.util.List;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.entity.Sprint;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.project.repository.SprintRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SprintServiceTest {

    @Mock private SprintRepository sprintRepository;
    @Mock private ProjectRepository projectRepository;
    @Mock private IssueRepository issueRepository;
    @Mock private SprintReportService sprintReportService;
    @Mock private SprintIssueSnapshotRepository snapshotRepository;
    @Mock private com.hdung7903.erp.shared.audit.AuditLogService auditLogService;

    @InjectMocks private SprintService service;

    private Project project;

    @BeforeEach
    void setUp() {
        project = Project.builder().id(UUID.randomUUID()).projectKey("HDW").build();
        lenient().when(sprintRepository.save(any(Sprint.class))).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(sprintReportService.mapSprint(any())).thenAnswer(inv -> {
            Sprint s = inv.getArgument(0);
            return SprintDto.builder().id(s.getId()).name(s.getName()).status(s.getStatus()).build();
        });
    }

    private Sprint sprint(String status) {
        return Sprint.builder().id(UUID.randomUUID()).project(project).name("Sprint X").status(status).build();
    }

    @Test
    void createSprint_startsInPlanning() {
        when(projectRepository.findById(project.getId())).thenReturn(Optional.of(project));
        CreateSprintRequest req = new CreateSprintRequest();
        req.setName(" Sprint 2 ");
        req.setStartDate(LocalDate.of(2027, 1, 4));
        req.setEndDate(LocalDate.of(2027, 1, 15));

        SprintDto dto = service.createSprint(project.getId(), req);

        assertThat(dto.getStatus()).isEqualTo("PLANNING");
        assertThat(dto.getName()).isEqualTo("Sprint 2");
    }

    @Test
    void createSprint_endBeforeStart_isRejected() {
        when(projectRepository.findById(project.getId())).thenReturn(Optional.of(project));
        CreateSprintRequest req = new CreateSprintRequest();
        req.setName("Bad");
        req.setStartDate(LocalDate.of(2027, 1, 10));
        req.setEndDate(LocalDate.of(2027, 1, 1));

        assertThatThrownBy(() -> service.createSprint(project.getId(), req))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void startSprint_whenAnotherIsActive_isRejected() {
        Sprint planning = sprint("PLANNING");
        when(sprintRepository.findById(planning.getId())).thenReturn(Optional.of(planning));
        when(sprintRepository.findFirstByProjectIdAndStatus(project.getId(), "ACTIVE"))
                .thenReturn(Optional.of(sprint("ACTIVE")));

        assertThatThrownBy(() -> service.startSprint(planning.getId()))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void startSprint_setsActiveAndDates() {
        Sprint planning = sprint("PLANNING");
        when(sprintRepository.findById(planning.getId())).thenReturn(Optional.of(planning));
        when(sprintRepository.findFirstByProjectIdAndStatus(project.getId(), "ACTIVE")).thenReturn(Optional.empty());

        SprintDto dto = service.startSprint(planning.getId());

        assertThat(dto.getStatus()).isEqualTo("ACTIVE");
        assertThat(planning.getStartDate()).isNotNull();
        assertThat(planning.getEndDate()).isAfter(planning.getStartDate());
    }

    @Test
    void completeSprint_movesUnfinishedToBacklogByDefault() {
        Sprint active = sprint("ACTIVE");
        when(sprintRepository.findById(active.getId())).thenReturn(Optional.of(active));

        SprintDto dto = service.completeSprint(active.getId(), null);

        verify(issueRepository).moveUnfinishedIssues(eq(active.getId()), isNull());
        assertThat(dto.getStatus()).isEqualTo("COMPLETED");
    }

    @Test
    void completeSprint_movesUnfinishedToTargetSprint() {
        Sprint active = sprint("ACTIVE");
        Sprint next = sprint("PLANNING");
        when(sprintRepository.findById(active.getId())).thenReturn(Optional.of(active));
        when(sprintRepository.findById(next.getId())).thenReturn(Optional.of(next));
        CompleteSprintRequest req = new CompleteSprintRequest();
        req.setMoveUnfinishedToSprintId(next.getId());

        service.completeSprint(active.getId(), req);

        verify(issueRepository).moveUnfinishedIssues(active.getId(), next.getId());
    }

    @Test
    void completeSprint_notActive_isRejected() {
        Sprint planning = sprint("PLANNING");
        when(sprintRepository.findById(planning.getId())).thenReturn(Optional.of(planning));

        assertThatThrownBy(() -> service.completeSprint(planning.getId(), null))
                .isInstanceOf(IllegalStateException.class);
        verifyNoInteractions(issueRepository);
    }

    private Issue issue(String key, String status, Integer points) {
        return Issue.builder().id(UUID.randomUUID()).issueKey(key).title("t " + key).status(status)
                .storyPoints(points).build();
    }

    private UpdateSprintRequest update(String name) {
        UpdateSprintRequest r = new UpdateSprintRequest();
        r.setName(name);
        r.setGoal("goal");
        r.setStartDate(LocalDate.of(2027, 2, 1));
        r.setEndDate(LocalDate.of(2027, 2, 14));
        r.setCapacityPoints(20);
        return r;
    }

    @Test
    void updateSprint_planningAndActiveAreEditable() {
        for (String status : new String[] {"PLANNING", "ACTIVE"}) {
            Sprint sp = sprint(status);
            when(sprintRepository.findById(sp.getId())).thenReturn(Optional.of(sp));
            service.updateSprint(sp.getId(), update(" Renamed "));
            assertThat(sp.getName()).isEqualTo("Renamed");
            assertThat(sp.getCapacityPoints()).isEqualTo(20);
            assertThat(sp.getGoal()).isEqualTo("goal");
            assertThat(sp.getStartDate()).isNotNull();
        }
    }

    @Test
    void updateSprint_activeCannotClearDates_andKeepsRealStartTime() {
        Sprint sp = sprint("ACTIVE");
        java.time.LocalDateTime started = java.time.LocalDateTime.of(2027, 2, 1, 10, 32);
        sp.setStartDate(started);
        when(sprintRepository.findById(sp.getId())).thenReturn(Optional.of(sp));

        UpdateSprintRequest cleared = update("x");
        cleared.setStartDate(null);
        assertThatThrownBy(() -> service.updateSprint(sp.getId(), cleared)).isInstanceOf(IllegalArgumentException.class);
        assertThat(sp.getStartDate()).isEqualTo(started);

        service.updateSprint(sp.getId(), update("Renamed")); // same start day (2027-02-01)
        assertThat(sp.getStartDate()).isEqualTo(started);
    }

    @Test
    void updateSprint_completedIsRejected() {
        Sprint sp = sprint("COMPLETED");
        when(sprintRepository.findById(sp.getId())).thenReturn(Optional.of(sp));
        assertThatThrownBy(() -> service.updateSprint(sp.getId(), update("x")))
                .isInstanceOf(IllegalStateException.class);
        verify(sprintRepository, never()).save(any());
    }

    @Test
    void updateSprint_endBeforeStartIsRejected() {
        Sprint sp = sprint("PLANNING");
        when(sprintRepository.findById(sp.getId())).thenReturn(Optional.of(sp));
        UpdateSprintRequest r = update("x");
        r.setEndDate(LocalDate.of(2027, 1, 1));
        assertThatThrownBy(() -> service.updateSprint(sp.getId(), r)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void deleteSprint_planningMovesIssuesToTopOfBacklogInSprintOrder_andAudits() {
        Sprint sp = sprint("PLANNING");
        Issue second = Issue.builder().id(UUID.randomUUID()).sprint(sp).rankValue(5000d).build();
        Issue first = Issue.builder().id(UUID.randomUUID()).sprint(sp).rankValue(3000d).build();
        when(sprintRepository.findById(sp.getId())).thenReturn(Optional.of(sp));
        when(issueRepository.findBySprintId(sp.getId())).thenReturn(List.of(second, first));
        when(issueRepository.findMinRank(project.getId())).thenReturn(1000d);

        service.deleteSprint(sp.getId(), null);

        assertThat(first.getSprint()).isNull();
        assertThat(second.getSprint()).isNull();
        // Both go above the current top (1000) and keep their relative sprint order.
        assertThat(first.getRankValue()).isEqualTo(-1000d);
        assertThat(second.getRankValue()).isEqualTo(0d);
        verify(issueRepository).saveAll(List.of(first, second));
        verify(sprintRepository).delete(sp);
        verify(auditLogService).saveLog(isNull(), eq("SYSTEM"), eq("DELETE"), eq("Sprint"), eq(sp.getId()), any());
    }

    @Test
    void deleteSprint_activeOrCompletedIsRejected() {
        for (String status : new String[] {"ACTIVE", "COMPLETED"}) {
            Sprint sp = sprint(status);
            when(sprintRepository.findById(sp.getId())).thenReturn(Optional.of(sp));
            assertThatThrownBy(() -> service.deleteSprint(sp.getId(), null)).isInstanceOf(IllegalStateException.class);
            verify(sprintRepository, never()).delete(sp);
        }
        verify(issueRepository, never()).saveAll(any());
    }

    @Test
    @SuppressWarnings("unchecked")
    void startSprint_snapshotsCommittedPoints() {
        Sprint planning = sprint("PLANNING");
        when(sprintRepository.findById(planning.getId())).thenReturn(Optional.of(planning));
        when(sprintRepository.findFirstByProjectIdAndStatus(project.getId(), "ACTIVE")).thenReturn(Optional.empty());
        when(issueRepository.findBySprintId(planning.getId()))
                .thenReturn(List.of(issue("A-1", "TODO", 3), issue("A-2", "TODO", null), issue("A-3", "TODO", 5)));

        service.startSprint(planning.getId());

        assertThat(planning.getCommittedPoints()).isEqualTo(8);
        org.mockito.ArgumentCaptor<Iterable<SprintIssueSnapshot>> cap = org.mockito.ArgumentCaptor.forClass(Iterable.class);
        verify(snapshotRepository).saveAll(cap.capture());
        assertThat(cap.getValue()).hasSize(3).allMatch(x -> "START".equals(x.getPhase()));
    }

    @Test
    void createSprint_storesCapacity() {
        when(projectRepository.findById(project.getId())).thenReturn(Optional.of(project));
        CreateSprintRequest req = new CreateSprintRequest();
        req.setName("S");
        req.setCapacityPoints(30);
        service.createSprint(project.getId(), req);
        verify(sprintRepository).save(argThat((Sprint x) -> Integer.valueOf(30).equals(x.getCapacityPoints())));
    }

    @Test
    void completeSprint_snapshotsEndScopeBeforeMovingIssues() {
        Sprint active = sprint("ACTIVE");
        when(sprintRepository.findById(active.getId())).thenReturn(Optional.of(active));
        when(issueRepository.findBySprintId(active.getId())).thenReturn(List.of(issue("A-1", "DONE", 2)));

        service.completeSprint(active.getId(), null);

        org.mockito.InOrder order = inOrder(snapshotRepository, issueRepository);
        order.verify(snapshotRepository).saveAll(any());
        order.verify(issueRepository).moveUnfinishedIssues(eq(active.getId()), isNull());
    }
}
