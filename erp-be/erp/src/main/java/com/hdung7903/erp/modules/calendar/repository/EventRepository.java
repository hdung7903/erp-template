package com.hdung7903.erp.modules.calendar.repository;

import com.hdung7903.erp.modules.calendar.entity.Event;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface EventRepository extends JpaRepository<Event, UUID> {

    @Query("SELECT COUNT(e) > 0 FROM Event e WHERE e.location = :location " +
           "AND NOT (e.endTime <= :startTime OR e.startTime >= :endTime)")
    boolean existsConflict(@Param("location") String location, 
                          @Param("startTime") LocalDateTime startTime, 
                          @Param("endTime") LocalDateTime endTime);

    @Query("SELECT COUNT(e) > 0 FROM Event e WHERE e.location = :location AND e.id <> :eventId " +
           "AND NOT (e.endTime <= :startTime OR e.startTime >= :endTime)")
    boolean existsConflictExcludingEvent(@Param("location") String location,
                                         @Param("startTime") LocalDateTime startTime,
                                         @Param("endTime") LocalDateTime endTime,
                                         @Param("eventId") UUID eventId);

    @EntityGraph(attributePaths = {"project", "createdBy"})
    List<Event> findByStartTimeBetween(LocalDateTime start, LocalDateTime end);

    @Override
    @EntityGraph(attributePaths = {"project", "createdBy"})
    List<Event> findAll();
}
