package com.hdung7903.erp.modules.project.repository;

import com.hdung7903.erp.modules.project.entity.BoardWipLimit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface BoardWipLimitRepository extends JpaRepository<BoardWipLimit, UUID> {
    List<BoardWipLimit> findByProjectId(UUID projectId);
}
