package com.hdung7903.erp.modules.release.service;

import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.release.dto.CreateReleaseRequest;
import com.hdung7903.erp.modules.release.dto.ReleaseDto;
import com.hdung7903.erp.modules.release.entity.Release;
import com.hdung7903.erp.modules.release.repository.ReleaseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ReleaseService {

    private static final String DONE = "DONE";

    private final ReleaseRepository releaseRepository;
    private final ProjectRepository projectRepository;
    private final IssueRepository issueRepository;

    @Transactional(readOnly = true)
    public List<ReleaseDto> list(UUID projectId) {
        return releaseRepository.findByProject(projectId).stream().map(this::toDto).toList();
    }

    @Transactional
    public ReleaseDto create(UUID projectId, CreateReleaseRequest req) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new NoSuchElementException("Dự án không tồn tại."));
        String version = req.getVersion().trim();
        if (releaseRepository.existsByProjectIdAndVersion(projectId, version)) {
            throw new IllegalStateException("Phiên bản " + version + " đã tồn tại trong dự án.");
        }
        Release saved = releaseRepository.save(Release.builder().project(project).version(version)
                .name(req.getName()).description(req.getDescription()).releaseDate(req.getReleaseDate()).build());
        return toDto(saved);
    }

    @Transactional
    public ReleaseDto addIssues(UUID releaseId, List<UUID> issueIds) {
        Release release = find(releaseId);
        requirePlanned(release);
        for (UUID id : issueIds) {
            Issue issue = issueRepository.findById(id)
                    .orElseThrow(() -> new NoSuchElementException("Issue không tồn tại."));
            if (!issue.getProject().getId().equals(release.getProject().getId())) {
                throw new IllegalArgumentException("Issue " + issue.getIssueKey() + " không thuộc dự án của release.");
            }
            release.getIssues().add(issue);
        }
        return toDto(releaseRepository.save(release));
    }

    @Transactional
    public ReleaseDto removeIssue(UUID releaseId, UUID issueId) {
        Release release = find(releaseId);
        requirePlanned(release);
        release.getIssues().removeIf(i -> i.getId().equals(issueId));
        return toDto(releaseRepository.save(release));
    }

    @Transactional
    public ReleaseDto publish(UUID releaseId) {
        Release release = find(releaseId);
        requirePlanned(release);
        release.setStatus("RELEASED");
        release.setReleaseDate(LocalDate.now());
        return toDto(releaseRepository.save(release));
    }

    @Transactional
    public void delete(UUID releaseId) {
        Release release = find(releaseId);
        requirePlanned(release);
        releaseRepository.delete(release);
    }

    /** Markdown release notes: finished issues grouped by type; unfinished ones are listed separately. */
    @Transactional(readOnly = true)
    public String releaseNotes(UUID releaseId) {
        Release r = find(releaseId);
        List<Issue> issues = r.getIssues().stream().sorted(Comparator.comparing(Issue::getIssueKey)).toList();
        StringBuilder md = new StringBuilder();
        md.append("# ").append(r.getProject().getProjectKey()).append(' ').append(r.getVersion());
        if (r.getName() != null && !r.getName().isBlank()) md.append(" — ").append(r.getName());
        md.append('\n');
        if (r.getReleaseDate() != null) md.append("\n_").append(r.getReleaseDate()).append("_\n");
        if (r.getDescription() != null && !r.getDescription().isBlank()) md.append('\n').append(r.getDescription()).append('\n');

        section(md, "Tính năng mới", issues, i -> DONE.equals(i.getStatus()) && ("STORY".equals(i.getIssueType()) || "EPIC".equals(i.getIssueType())));
        section(md, "Sửa lỗi", issues, i -> DONE.equals(i.getStatus()) && "BUG".equals(i.getIssueType()));
        section(md, "Cải tiến khác", issues, i -> DONE.equals(i.getStatus())
                && !"STORY".equals(i.getIssueType()) && !"EPIC".equals(i.getIssueType()) && !"BUG".equals(i.getIssueType()));
        section(md, "Chưa hoàn thành (không nằm trong bản phát hành)", issues, i -> !DONE.equals(i.getStatus()));
        return md.toString();
    }

    private void section(StringBuilder md, String title, List<Issue> all, java.util.function.Predicate<Issue> filter) {
        List<Issue> items = all.stream().filter(filter).toList();
        if (items.isEmpty()) return;
        md.append("\n## ").append(title).append("\n\n");
        for (Issue i : items) md.append("- **").append(i.getIssueKey()).append("** ").append(i.getTitle()).append('\n');
    }

    @Transactional(readOnly = true)
    public UUID projectIdOf(UUID releaseId) {
        return find(releaseId).getProject().getId();
    }

    private Release find(UUID id) {
        return releaseRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Release không tồn tại."));
    }

    private void requirePlanned(Release r) {
        if (!"PLANNED".equals(r.getStatus())) {
            throw new IllegalStateException("Release đã được công bố, không thể chỉnh sửa.");
        }
    }

    private ReleaseDto toDto(Release r) {
        List<ReleaseDto.IssueRef> refs = r.getIssues().stream().sorted(Comparator.comparing(Issue::getIssueKey))
                .map(i -> ReleaseDto.IssueRef.builder().id(i.getId()).issueKey(i.getIssueKey()).title(i.getTitle())
                        .issueType(i.getIssueType()).status(i.getStatus()).build()).toList();
        return ReleaseDto.builder().id(r.getId()).projectId(r.getProject().getId())
                .projectKey(r.getProject().getProjectKey()).version(r.getVersion()).name(r.getName())
                .description(r.getDescription()).releaseDate(r.getReleaseDate()).status(r.getStatus())
                .issueCount(refs.size()).doneCount((int) refs.stream().filter(i -> DONE.equals(i.getStatus())).count())
                .issues(refs).build();
    }
}
