package com.hdung7903.erp.modules.issue.service;

import com.hdung7903.erp.modules.issue.dto.IssueRelationDto;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.entity.IssueRelation;
import com.hdung7903.erp.modules.issue.repository.IssueRelationRepository;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class IssueRelationService {

    private final IssueRelationRepository relationRepository;
    private final IssueRepository issueRepository;

    @Transactional(readOnly = true)
    public List<IssueRelationDto> list(UUID issueId) {
        return relationRepository.findAllFor(issueId).stream().map(r -> toDto(r, issueId)).toList();
    }

    /**
     * @param type BLOCKS (this blocks other), BLOCKED_BY (other blocks this) or RELATES
     */
    @Transactional
    public IssueRelationDto add(UUID issueId, UUID otherId, String type) {
        if (type == null) throw new IllegalArgumentException("Thiếu loại liên kết.");
        if (issueId.equals(otherId)) throw new IllegalArgumentException("Không thể liên kết issue với chính nó.");
        Issue issue = find(issueId);
        Issue other = find(otherId);
        if (!issue.getProject().getId().equals(other.getProject().getId())) {
            throw new IllegalArgumentException("Chỉ liên kết các issue trong cùng một dự án.");
        }
        String normalized = type.trim().toUpperCase();
        Issue source;
        Issue target;
        String stored;
        switch (normalized) {
            case "BLOCKS" -> { source = issue; target = other; stored = IssueRelation.BLOCKS; }
            case "BLOCKED_BY" -> { source = other; target = issue; stored = IssueRelation.BLOCKS; }
            case "RELATES" -> { source = issue; target = other; stored = IssueRelation.RELATES; }
            default -> throw new IllegalArgumentException("Loại liên kết không hợp lệ: " + type);
        }
        boolean duplicate = relationRepository.existsBySourceIdAndTargetIdAndRelationType(source.getId(), target.getId(), stored)
                || (IssueRelation.RELATES.equals(stored)
                    && relationRepository.existsBySourceIdAndTargetIdAndRelationType(target.getId(), source.getId(), stored));
        if (duplicate) throw new IllegalStateException("Liên kết này đã tồn tại.");
        if (IssueRelation.BLOCKS.equals(stored)
                && relationRepository.existsBySourceIdAndTargetIdAndRelationType(target.getId(), source.getId(), stored)) {
            throw new IllegalStateException("Hai issue không thể chặn lẫn nhau.");
        }
        IssueRelation saved = relationRepository.save(IssueRelation.builder()
                .source(source).target(target).relationType(stored).build());
        return toDto(saved, issueId);
    }

    @Transactional(readOnly = true)
    public UUID projectIdOfRelation(UUID relationId) {
        return relationRepository.findById(relationId)
                .orElseThrow(() -> new NoSuchElementException("Liên kết không tồn tại."))
                .getSource().getProject().getId();
    }

    @Transactional
    public void remove(UUID relationId) {
        if (!relationRepository.existsById(relationId)) throw new NoSuchElementException("Liên kết không tồn tại.");
        relationRepository.deleteById(relationId);
    }

    /** Open issues that still block this one. */
    @Transactional(readOnly = true)
    public List<Issue> openBlockers(UUID issueId) {
        return relationRepository.findBlockers(issueId).stream()
                .map(IssueRelation::getSource)
                .filter(i -> !"DONE".equals(i.getStatus()))
                .toList();
    }

    private Issue find(UUID id) {
        return issueRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Công việc không tồn tại."));
    }

    private IssueRelationDto toDto(IssueRelation r, UUID viewer) {
        boolean viewerIsSource = r.getSource().getId().equals(viewer);
        Issue other = viewerIsSource ? r.getTarget() : r.getSource();
        String type = IssueRelation.RELATES.equals(r.getRelationType()) ? "RELATES"
                : viewerIsSource ? "BLOCKS" : "BLOCKED_BY";
        return IssueRelationDto.builder().id(r.getId()).type(type).issueId(other.getId())
                .issueKey(other.getIssueKey()).title(other.getTitle()).status(other.getStatus()).build();
    }
}
