package com.hdung7903.erp.modules.project.service;

import com.hdung7903.erp.modules.project.dto.BoardWipLimitsDto;
import com.hdung7903.erp.modules.project.dto.UpdateWipLimitsRequest;
import com.hdung7903.erp.modules.project.dto.WipLimitDto;
import com.hdung7903.erp.modules.project.entity.BoardWipLimit;
import com.hdung7903.erp.modules.project.entity.ProjectMember;
import com.hdung7903.erp.modules.project.repository.BoardWipLimitRepository;
import com.hdung7903.erp.modules.project.repository.ProjectMemberRepository;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.shared.audit.AuditLogService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/** Per-project, per-column WIP limits of the board. Members read; PROJECT_EDIT or a project lead writes. */
@Service
@RequiredArgsConstructor
public class BoardWipLimitService {

    public static final List<String> BOARD_STATUSES = List.of("TODO", "IN_PROGRESS", "IN_REVIEW", "DONE");
    /** Project roles that count as "project lead". */
    public static final Set<String> LEAD_ROLES = Set.of("SCRUM_MASTER", "PRODUCT_OWNER");

    private final BoardWipLimitRepository limitRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository memberRepository;
    private final ProjectAccessService access;
    private final AuditLogService auditLogService;

    @Transactional(readOnly = true)
    public BoardWipLimitsDto get(UUID projectId, CustomUserDetails user) {
        access.assertCanAccess(projectId, user);
        return BoardWipLimitsDto.builder().limits(toDtos(limitRepository.findByProjectId(projectId)))
                .canEdit(canEdit(projectId, user)).build();
    }

    @Transactional
    public BoardWipLimitsDto replace(UUID projectId, UpdateWipLimitsRequest request, CustomUserDetails user) {
        access.assertCanAccess(projectId, user);
        if (!canEdit(projectId, user)) {
            throw new AccessDeniedException("Chỉ quản trị dự án hoặc trưởng dự án mới được sửa giới hạn WIP.");
        }
        if (!projectRepository.existsById(projectId)) {
            throw new NoSuchElementException("Dự án không tồn tại.");
        }
        Map<String, Integer> wanted = new LinkedHashMap<>();
        for (WipLimitDto l : request.getLimits()) {
            if (!BOARD_STATUSES.contains(l.getStatus())) {
                throw new IllegalArgumentException("Cột không hợp lệ: " + l.getStatus());
            }
            if (wanted.containsKey(l.getStatus())) {
                throw new IllegalArgumentException("Cột bị trùng: " + l.getStatus());
            }
            wanted.put(l.getStatus(), l.getLimit());
        }
        List<BoardWipLimit> existing = limitRepository.findByProjectId(projectId);
        Map<String, BoardWipLimit> byStatus = existing.stream()
                .collect(Collectors.toMap(BoardWipLimit::getStatus, x -> x));
        // Columns missing from the request are cleared too: PUT replaces the whole set.
        List<BoardWipLimit> toSave = new ArrayList<>();
        List<BoardWipLimit> toDelete = new ArrayList<>();
        for (String status : BOARD_STATUSES) {
            Integer limit = wanted.get(status);
            BoardWipLimit row = byStatus.get(status);
            if (limit == null) {
                if (row != null) toDelete.add(row);
            } else if (row == null) {
                toSave.add(BoardWipLimit.builder().projectId(projectId).status(status).wipLimit(limit).build());
            } else if (row.getWipLimit() != limit) {
                row.setWipLimit(limit);
                toSave.add(row);
            }
        }
        limitRepository.deleteAll(toDelete);
        limitRepository.saveAll(toSave);
        auditLogService.saveLog(user.getUser().getId(), user.getUser().getEmail(), "UPDATE_WIP_LIMITS",
                "Project", projectId, describe(wanted));
        return BoardWipLimitsDto.builder().limits(toDtos(limitRepository.findByProjectId(projectId)))
                .canEdit(true).build();
    }

    boolean canEdit(UUID projectId, CustomUserDetails user) {
        if (access.hasGlobalAccess(user)) return true;
        return memberRepository.findByProjectIdAndUserId(projectId, user.getUser().getId())
                .map(ProjectMember::getProjectRole).map(LEAD_ROLES::contains).orElse(false);
    }

    private static List<WipLimitDto> toDtos(List<BoardWipLimit> rows) {
        return rows.stream()
                .sorted(Comparator.comparingInt(r -> BOARD_STATUSES.indexOf(r.getStatus())))
                .map(r -> new WipLimitDto(r.getStatus(), r.getWipLimit()))
                .toList();
    }

    private static String describe(Map<String, Integer> wanted) {
        return BOARD_STATUSES.stream()
                .map(s -> s + "=" + (wanted.get(s) == null ? "none" : wanted.get(s)))
                .collect(Collectors.joining(", "));
    }
}
