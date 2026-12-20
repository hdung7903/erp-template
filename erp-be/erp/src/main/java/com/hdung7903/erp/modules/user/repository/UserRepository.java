package com.hdung7903.erp.modules.user.repository;

import com.hdung7903.erp.modules.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID>, JpaSpecificationExecutor<User> {
    Optional<User> findByEmail(String email);
    long countByStatus(String status);
    boolean existsByRole_NameAndStatus(String roleName, String status);

    java.util.List<User> findByRole_NameIn(java.util.Collection<String> roleNames);
}
