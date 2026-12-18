package com.hdung7903.erp.modules.project.service;

import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.dto.CompleteSprintRequest;
import com.hdung7903.erp.modules.project.dto.CreateSprintRequest;
import com.hdung7903.erp.modules.project.dto.SprintDto;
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
}
