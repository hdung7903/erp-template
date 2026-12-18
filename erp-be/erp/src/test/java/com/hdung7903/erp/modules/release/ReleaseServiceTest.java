package com.hdung7903.erp.modules.release;

import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.release.dto.CreateReleaseRequest;
import com.hdung7903.erp.modules.release.entity.Release;
import com.hdung7903.erp.modules.release.repository.ReleaseRepository;
import com.hdung7903.erp.modules.release.service.ReleaseService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReleaseServiceTest {

    @Mock ReleaseRepository releaseRepository;
    @Mock ProjectRepository projectRepository;
    @Mock IssueRepository issueRepository;
    @InjectMocks ReleaseService service;

    Project project;
    Release release;

    @BeforeEach
    void setUp() {
        project = Project.builder().id(UUID.randomUUID()).projectKey("HDW").name("P").build();
        release = Release.builder().id(UUID.randomUUID()).project(project).version("1.0.0").name("First").build();
    }

    private Issue issue(String key, String type, String status, Project p) {
        return Issue.builder().id(UUID.randomUUID()).project(p).issueKey(key).title("T " + key)
                .issueType(type).status(status).build();
    }

    @Test
    void notesGroupDoneIssuesByTypeAndListUnfinishedSeparately() {
        release.getIssues().addAll(List.of(
                issue("HDW-1", "STORY", "DONE", project), issue("HDW-2", "BUG", "DONE", project),
                issue("HDW-3", "TASK", "DONE", project), issue("HDW-4", "STORY", "IN_PROGRESS", project)));
        when(releaseRepository.findById(release.getId())).thenReturn(Optional.of(release));

        String md = service.releaseNotes(release.getId());

        assertTrue(md.startsWith("# HDW 1.0.0 — First"));
        assertTrue(md.indexOf("Tính năng mới") < md.indexOf("HDW-1"));
        assertTrue(md.indexOf("Sửa lỗi") < md.indexOf("HDW-2"));
        assertTrue(md.indexOf("Cải tiến khác") < md.indexOf("HDW-3"));
        assertTrue(md.indexOf("Chưa hoàn thành") < md.indexOf("HDW-4"));
    }

    @Test
    void duplicateVersionRejected() {
        CreateReleaseRequest req = new CreateReleaseRequest();
        req.setVersion(" 1.0.0 ");
        when(projectRepository.findById(project.getId())).thenReturn(Optional.of(project));
        when(releaseRepository.existsByProjectIdAndVersion(project.getId(), "1.0.0")).thenReturn(true);
        assertThrows(IllegalStateException.class, () -> service.create(project.getId(), req));
    }

    @Test
    void cannotAddIssueFromOtherProject() {
        Project other = Project.builder().id(UUID.randomUUID()).projectKey("ACM").build();
        Issue foreign = issue("ACM-1", "TASK", "DONE", other);
        when(releaseRepository.findById(release.getId())).thenReturn(Optional.of(release));
        when(issueRepository.findById(foreign.getId())).thenReturn(Optional.of(foreign));
        assertThrows(IllegalArgumentException.class, () -> service.addIssues(release.getId(), List.of(foreign.getId())));
    }

    @Test
    void publishedReleaseIsImmutable() {
        when(releaseRepository.findById(release.getId())).thenReturn(Optional.of(release));
        when(releaseRepository.save(release)).thenReturn(release);
        assertEquals("RELEASED", service.publish(release.getId()).getStatus());
        assertNotNull(release.getReleaseDate());
        assertThrows(IllegalStateException.class, () -> service.publish(release.getId()));
        assertThrows(IllegalStateException.class, () -> service.delete(release.getId()));
    }
}
