package com.hdung7903.erp.modules.project.service;

import com.hdung7903.erp.modules.project.repository.ProjectMemberRepository;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Project-level authorisation. Role permissions say what a user may do in general;
 * this decides which projects they may do it in: members only, unless the user holds
 * PROJECT_EDIT (admins and PMs), who can see every project.
 */
@Service
@RequiredArgsConstructor
public class ProjectAccessService {

    public static final String BYPASS_AUTHORITY = "PROJECT_EDIT";

    private final ProjectMemberRepository memberRepository;

    public boolean hasGlobalAccess(CustomUserDetails user) {
        return user.getAuthorities().stream().anyMatch(a -> BYPASS_AUTHORITY.equals(a.getAuthority()));
    }

    @Transactional(readOnly = true)
    public boolean canAccess(UUID projectId, CustomUserDetails user) {
        return hasGlobalAccess(user) || memberRepository.existsByProjectIdAndUserId(projectId, user.getUser().getId());
    }

    public void assertCanAccess(UUID projectId, CustomUserDetails user) {
        if (!canAccess(projectId, user)) {
            throw new AccessDeniedException("Bạn không phải thành viên của dự án này.");
        }
    }

    /** Null means unrestricted. */
    @Transactional(readOnly = true)
    public List<UUID> visibleProjectIds(CustomUserDetails user) {
        return hasGlobalAccess(user) ? null : memberRepository.findProjectIdsByUserId(user.getUser().getId());
    }
}
