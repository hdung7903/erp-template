package com.hdung7903.erp.modules.worklog.repository;

import com.hdung7903.erp.modules.worklog.entity.TimesheetSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TimesheetSubmissionRepository extends JpaRepository<TimesheetSubmission, UUID> {

    Optional<TimesheetSubmission> findByUserIdAndWeekStart(UUID userId, LocalDate weekStart);

    boolean existsByUserIdAndWeekStartAndStatusIn(UUID userId, LocalDate weekStart, Collection<String> statuses);

    @Query("SELECT s FROM TimesheetSubmission s JOIN FETCH s.user WHERE s.status = :status ORDER BY s.submittedAt ASC")
    List<TimesheetSubmission> findByStatusWithUser(@Param("status") String status);
}
