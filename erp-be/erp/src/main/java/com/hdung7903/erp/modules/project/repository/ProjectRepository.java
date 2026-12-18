package com.hdung7903.erp.modules.project.repository;

import com.hdung7903.erp.modules.project.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface ProjectRepository extends JpaRepository<Project, UUID> {
    org.springframework.data.domain.Page<Project> findByIdIn(java.util.Collection<UUID> ids, org.springframework.data.domain.Pageable pageable);

    java.util.Optional<Project> findByProjectKey(String projectKey);
}
