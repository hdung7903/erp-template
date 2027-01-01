package com.hdung7903.erp.modules.project.repository;

import com.hdung7903.erp.modules.project.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface ProjectRepository extends JpaRepository<Project, UUID> {
    org.springframework.data.domain.Page<Project> findByIdIn(java.util.Collection<UUID> ids, org.springframework.data.domain.Pageable pageable);

    java.util.Optional<Project> findByProjectKey(String projectKey);

    /** Row-locks the project so per-project sequences (e.g. epic keys) are generated one at a time. */
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("SELECT p FROM Project p WHERE p.id = :id")
    java.util.Optional<Project> findByIdForUpdate(@org.springframework.data.repository.query.Param("id") UUID id);
}
