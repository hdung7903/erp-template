package com.hdung7903.erp.modules.hrm.repository;

import com.hdung7903.erp.modules.hrm.entity.LeaveRequestApproval;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface LeaveRequestApprovalRepository extends JpaRepository<LeaveRequestApproval, UUID> {
}
