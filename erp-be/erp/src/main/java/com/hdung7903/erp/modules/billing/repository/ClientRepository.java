package com.hdung7903.erp.modules.billing.repository;

import com.hdung7903.erp.modules.billing.entity.Client;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ClientRepository extends JpaRepository<Client, UUID> {
}
