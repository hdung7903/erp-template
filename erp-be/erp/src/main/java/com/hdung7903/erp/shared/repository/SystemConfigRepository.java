package com.hdung7903.erp.shared.repository;

import com.hdung7903.erp.shared.entity.SharedSystemConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository("sharedSystemConfigRepository")
public interface SystemConfigRepository extends JpaRepository<SharedSystemConfig, UUID> {
}
