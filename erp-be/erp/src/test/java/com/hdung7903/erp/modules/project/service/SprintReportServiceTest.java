package com.hdung7903.erp.modules.project.service;

import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.dto.SprintReportDto;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.entity.Sprint;
import com.hdung7903.erp.modules.project.entity.SprintIssueSnapshot;
import com.hdung7903.erp.modules.project.repository.SprintIssueSnapshotRepository;
import com.hdung7903.erp.modules.project.repository.SprintRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SprintReportServiceTest {

    @Mock private SprintRepository sprintRepository;
    @Mock private IssueRepository issueRepository;
    @Mock private SprintIssueSnapshotRepository snapshotRepository;
    @InjectMocks private SprintReportService service;

    private Sprint sprint(String status) {
        return Sprint.builder().id(UUID.randomUUID()).project(Project.builder().id(UUID.randomUUID()).build())
                .name("S").status(status).build();
    }

    private Issue issue(UUID id, String status, int pts) {
        return Issue.builder().id(id).issueKey("K-" + pts).title("t").status(status).storyPoints(pts).build();
    }

    private SprintIssueSnapshot snap(Sprint s, UUID id, String phase, String status, int pts) {
        return SprintIssueSnapshot.builder().sprintId(s.getId()).issueId(id).phase(phase).issueKey("K-" + pts)
                .title("t").status(status).storyPoints(pts).build();
    }

    @Test
    void activeSprint_classifiesAddedRemovedAndCompleted() {
        Sprint s = sprint("ACTIVE");
        UUID kept = UUID.randomUUID(), removed = UUID.randomUUID(), added = UUID.randomUUID();
        when(sprintRepository.findById(s.getId())).thenReturn(Optional.of(s));
        when(snapshotRepository.existsBySprintIdAndPhase(s.getId(), "START")).thenReturn(true);
        when(snapshotRepository.findBySprintIdAndPhase(s.getId(), "START")).thenReturn(
                List.of(snap(s, kept, "START", "TODO", 3), snap(s, removed, "START", "TODO", 5)));
        when(issueRepository.findBySprintId(s.getId())).thenReturn(
                List.of(issue(kept, "DONE", 3), issue(added, "TODO", 8)));

        SprintReportDto r = service.getSprintReport(s.getId());

        assertThat(r.getCommittedPoints()).isEqualTo(8);
        assertThat(r.getAddedPoints()).isEqualTo(8);
        assertThat(r.getAddedIssues()).isEqualTo(1);
        assertThat(r.getRemovedPoints()).isEqualTo(5);
        assertThat(r.getCompletedPoints()).isEqualTo(3);
        assertThat(r.getIncompletePoints()).isEqualTo(8);
    }

    @Test
    void completedSprint_readsEndSnapshot() {
        Sprint s = sprint("COMPLETED");
        UUID done = UUID.randomUUID(), open = UUID.randomUUID();
        when(sprintRepository.findById(s.getId())).thenReturn(Optional.of(s));
        when(snapshotRepository.existsBySprintIdAndPhase(s.getId(), "END")).thenReturn(true);
        when(snapshotRepository.existsBySprintIdAndPhase(s.getId(), "START")).thenReturn(true);
        when(snapshotRepository.findBySprintIdAndPhase(s.getId(), "END")).thenReturn(
                List.of(snap(s, done, "END", "DONE", 2), snap(s, open, "END", "TODO", 4)));
        when(snapshotRepository.findBySprintIdAndPhase(s.getId(), "START")).thenReturn(
                List.of(snap(s, done, "START", "TODO", 2), snap(s, open, "START", "TODO", 4)));

        SprintReportDto r = service.getSprintReport(s.getId());

        assertThat(r.getCommittedPoints()).isEqualTo(6);
        assertThat(r.getCompletedIssues()).isEqualTo(1);
        assertThat(r.getIncompleteIssues()).isEqualTo(1);
        assertThat(r.getAddedIssues()).isZero();
        assertThat(r.getRemovedIssues()).isZero();
    }

    @Test
    void planningSprint_committedIsCurrentScope() {
        Sprint s = sprint("PLANNING");
        when(sprintRepository.findById(s.getId())).thenReturn(Optional.of(s));
        when(issueRepository.findBySprintId(s.getId())).thenReturn(List.of(issue(UUID.randomUUID(), "TODO", 5)));

        SprintReportDto r = service.getSprintReport(s.getId());

        assertThat(r.getCommittedPoints()).isEqualTo(5);
        assertThat(r.getAddedIssues()).isZero();
    }

    @Test
    void legacyCompletedSprint_withoutSnapshots_doesNotCrashAndIsFlagged() {
        // Completed before V31: no START/END snapshot, unfinished issues already moved out, points may be null.
        Sprint s = sprint("COMPLETED");
        Issue nullPoints = Issue.builder().id(UUID.randomUUID()).issueKey("K-N").title("t").status("DONE").build();
        when(sprintRepository.findById(s.getId())).thenReturn(Optional.of(s));
        when(snapshotRepository.existsBySprintIdAndPhase(s.getId(), "END")).thenReturn(false);
        when(snapshotRepository.existsBySprintIdAndPhase(s.getId(), "START")).thenReturn(false);
        when(issueRepository.findBySprintId(s.getId())).thenReturn(List.of(issue(UUID.randomUUID(), "DONE", 3), nullPoints));

        SprintReportDto r = service.getSprintReport(s.getId());

        assertThat(r.isLegacyData()).isTrue();
        assertThat(r.getCommittedPoints()).isEqualTo(3);
        assertThat(r.getCompletedPoints()).isEqualTo(3);
        assertThat(r.getCompletedIssues()).isEqualTo(2);
        assertThat(r.getAddedIssues()).isZero();
        assertThat(r.getRemovedIssues()).isZero();
    }

    @Test
    void activeSprintWithStartSnapshot_isNotLegacy_butPlanningNeverIs() {
        Sprint s = sprint("ACTIVE");
        when(sprintRepository.findById(s.getId())).thenReturn(Optional.of(s));
        when(snapshotRepository.existsBySprintIdAndPhase(s.getId(), "START")).thenReturn(true);
        when(snapshotRepository.findBySprintIdAndPhase(s.getId(), "START")).thenReturn(List.of());
        when(issueRepository.findBySprintId(s.getId())).thenReturn(List.of());
        assertThat(service.getSprintReport(s.getId()).isLegacyData()).isFalse();

        Sprint p = sprint("PLANNING");
        when(sprintRepository.findById(p.getId())).thenReturn(Optional.of(p));
        when(issueRepository.findBySprintId(p.getId())).thenReturn(List.of());
        assertThat(service.getSprintReport(p.getId()).isLegacyData()).isFalse();
    }

    @Test
    void velocity_usesCommittedSnapshotAndEndSnapshotForCompletedSprints() {
        UUID projectId = UUID.randomUUID();
        // Completed sprint: committed 10 at start, 3 done, the unfinished 7 points were moved to the backlog.
        Sprint done = sprint("COMPLETED");
        done.setCommittedPoints(10);
        done.setStartDate(java.time.LocalDateTime.of(2027, 1, 1, 0, 0));
        UUID finished = UUID.randomUUID(), moved = UUID.randomUUID();
        // Legacy completed sprint (no snapshots) falls back to live issues.
        Sprint legacy = sprint("COMPLETED");
        legacy.setStartDate(java.time.LocalDateTime.of(2026, 12, 1, 0, 0));
        when(sprintRepository.findByProjectId(projectId)).thenReturn(new java.util.ArrayList<>(List.of(done, legacy)));
        when(issueRepository.findBySprintId(done.getId())).thenReturn(List.of(issue(finished, "DONE", 3)));
        when(snapshotRepository.findBySprintIdAndPhase(done.getId(), "END")).thenReturn(
                List.of(snap(done, finished, "END", "DONE", 3), snap(done, moved, "END", "TODO", 7)));
        when(issueRepository.findBySprintId(legacy.getId())).thenReturn(List.of(issue(UUID.randomUUID(), "DONE", 5)));
        when(snapshotRepository.findBySprintIdAndPhase(legacy.getId(), "END")).thenReturn(List.of());

        var v = service.getVelocity(projectId);

        assertThat(v).hasSize(2);
        assertThat(v.get(0).getCommittedPoints()).isEqualTo(5);
        assertThat(v.get(0).getCompletedPoints()).isEqualTo(5);
        assertThat(v.get(1).getCommittedPoints()).isEqualTo(10);
        assertThat(v.get(1).getCompletedPoints()).isEqualTo(3);
    }
}
