package com.hdung7903.erp.modules.worklog.repository;

import com.hdung7903.erp.modules.worklog.entity.WorkLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Repository
public interface WorkLogRepository extends JpaRepository<WorkLog, UUID> {

    @Query("""
            SELECT w FROM WorkLog w JOIN FETCH w.user JOIN FETCH w.issue i JOIN FETCH i.project
            WHERE i.id = :issueId ORDER BY w.workDate DESC, w.createdAt DESC""")
    List<WorkLog> findByIssueId(@Param("issueId") UUID issueId);

    @Query("""
            SELECT w FROM WorkLog w JOIN FETCH w.user JOIN FETCH w.issue i JOIN FETCH i.project
            WHERE w.user.id = :userId AND w.workDate BETWEEN :from AND :to
            ORDER BY w.workDate, i.issueKey""")
    List<WorkLog> findByUserInRange(@Param("userId") UUID userId,
                                    @Param("from") LocalDate from,
                                    @Param("to") LocalDate to);

    @Query("""
            SELECT w FROM WorkLog w JOIN FETCH w.user u LEFT JOIN FETCH u.level JOIN FETCH w.issue i JOIN FETCH i.project p
            WHERE p.id = :projectId AND w.workDate BETWEEN :from AND :to
            ORDER BY w.workDate, i.issueKey""")
    List<WorkLog> findByProjectInRange(@Param("projectId") UUID projectId,
                                       @Param("from") LocalDate from,
                                       @Param("to") LocalDate to);

    @Query("SELECT COALESCE(SUM(w.hours), 0) FROM WorkLog w WHERE w.issue.id = :issueId")
    BigDecimal sumHoursByIssueId(@Param("issueId") UUID issueId);

    @Query("SELECT COALESCE(SUM(w.hours), 0) FROM WorkLog w WHERE w.user.id = :userId AND w.workDate = :date")
    BigDecimal sumHoursByUserAndDate(@Param("userId") UUID userId, @Param("date") LocalDate date);

    @Query("SELECT COALESCE(SUM(w.hours), 0) FROM WorkLog w WHERE w.issue.project.id = :projectId")
    BigDecimal sumHoursByProject(@Param("projectId") UUID projectId);

    /** Hours of a project per work date, used to convert T&M revenue at each day's exchange rate. */
    @Query("""
            SELECT w.workDate, SUM(w.hours) FROM WorkLog w
            WHERE w.issue.project.id = :projectId GROUP BY w.workDate""")
    List<Object[]> sumHoursByProjectGroupByDate(@Param("projectId") UUID projectId);

    /** Labour cost: hours x hourly rate of the author's job level. */
    @Query("""
            SELECT COALESCE(SUM(w.hours * COALESCE(l.hourlyRate, 0)), 0)
            FROM WorkLog w JOIN w.user u LEFT JOIN u.level l
            WHERE w.issue.project.id = :projectId""")
    BigDecimal sumCostByProject(@Param("projectId") UUID projectId);
}
