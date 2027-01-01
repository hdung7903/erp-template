package com.hdung7903.erp.modules.hrm.repository;

import com.hdung7903.erp.modules.hrm.entity.Timekeeping;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TimekeepingRepository extends JpaRepository<Timekeeping, UUID> {
    Optional<Timekeeping> findByUserIdAndWorkDate(UUID userId, LocalDate workDate);

    @EntityGraph(attributePaths = {"user"})
    List<Timekeeping> findByUserIdAndWorkDateBetween(UUID userId, LocalDate startDate, LocalDate endDate);

    @Override
    @EntityGraph(attributePaths = {"user"})
    List<Timekeeping> findAll();

    @EntityGraph(attributePaths = {"user"})
    List<Timekeeping> findByWorkDateBetween(LocalDate startDate, LocalDate endDate);
}
