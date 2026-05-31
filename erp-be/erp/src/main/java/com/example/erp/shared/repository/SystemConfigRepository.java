package com.example.erp.shared.repository;

import com.example.erp.shared.entity.SharedSystemConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository("sharedSystemConfigRepository")
public interface SystemConfigRepository extends JpaRepository<SharedSystemConfig, UUID> {
}
