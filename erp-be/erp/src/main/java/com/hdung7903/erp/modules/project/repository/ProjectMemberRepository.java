package com.hdung7903.erp.modules.project.repository;

import com.hdung7903.erp.modules.project.entity.ProjectMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface ProjectMemberRepository extends JpaRepository<ProjectMember, UUID> {
    java.util.List<ProjectMember> findByProjectId(UUID projectId);
    boolean existsByProjectIdAndUserId(UUID projectId, UUID userId);
    java.util.Optional<ProjectMember> findByProjectIdAndUserId(UUID projectId, UUID userId);
}
