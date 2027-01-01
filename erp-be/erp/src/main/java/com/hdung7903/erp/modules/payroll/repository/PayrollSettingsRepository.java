package com.hdung7903.erp.modules.payroll.repository;

import com.hdung7903.erp.modules.payroll.entity.PayrollSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface PayrollSettingsRepository extends JpaRepository<PayrollSettings, UUID> {
}
