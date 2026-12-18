package com.hdung7903.erp.modules.project.repository;

import com.hdung7903.erp.modules.project.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface ProjectRepository extends JpaRepository<Project, UUID> {
    java.util.Optional<Project> findByProjectKey(String projectKey);
}
