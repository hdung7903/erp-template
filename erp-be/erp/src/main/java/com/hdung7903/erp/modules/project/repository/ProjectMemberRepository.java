package com.hdung7903.erp.modules.project.repository;

import com.hdung7903.erp.modules.project.entity.ProjectMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface ProjectMemberRepository extends JpaRepository<ProjectMember, UUID> {
    java.util.List<ProjectMember> findByProjectId(UUID projectId);

    @org.springframework.data.jpa.repository.Query("SELECT m.project.id FROM ProjectMember m WHERE m.user.id = :userId")
    java.util.List<UUID> findProjectIdsByUserId(@org.springframework.data.repository.query.Param("userId") UUID userId);
    boolean existsByProjectIdAndUserId(UUID projectId, UUID userId);
    java.util.Optional<ProjectMember> findByProjectIdAndUserId(UUID projectId, UUID userId);
}
