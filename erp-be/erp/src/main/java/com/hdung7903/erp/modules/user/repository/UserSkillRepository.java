package com.hdung7903.erp.modules.user.repository;

import com.hdung7903.erp.modules.user.entity.UserSkill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.hdung7903.erp.modules.user.entity.User;
import java.util.List;
import java.util.UUID;

@Repository
public interface UserSkillRepository extends JpaRepository<UserSkill, UUID> {
    List<UserSkill> findByUser(User user);
}
