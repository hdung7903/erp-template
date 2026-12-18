package com.hdung7903.erp.modules.resource.service;

import com.hdung7903.erp.modules.hrm.entity.LeaveRequest;
import com.hdung7903.erp.modules.hrm.repository.LeaveRequestRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.resource.dto.AllocationDto;
import com.hdung7903.erp.modules.resource.dto.CreateAllocationRequest;
import com.hdung7903.erp.modules.resource.dto.UtilizationDto;
import com.hdung7903.erp.modules.resource.entity.Allocation;
import com.hdung7903.erp.modules.resource.repository.AllocationRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ResourceService {

    static final int MAX_WEEKS = 26;

    private final AllocationRepository allocationRepository;
    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final com.hdung7903.erp.modules.user.repository.UserSkillRepository skillRepository;

    @Transactional(readOnly = true)
    public List<AllocationDto> list(UUID projectId) {
        return allocationRepository.findAllWithFilter(projectId).stream().map(this::toDto).toList();
    }

    @Transactional
    public AllocationDto create(CreateAllocationRequest req) {
        if (req.getEndDate().isBefore(req.getStartDate())) {
            throw new IllegalArgumentException("Ngày kết thúc phải sau ngày bắt đầu.");
        }
        User user = userRepository.findById(req.getUserId())
                .orElseThrow(() -> new NoSuchElementException("Nhân sự không tồn tại."));
        Project project = projectRepository.findById(req.getProjectId())
                .orElseThrow(() -> new NoSuchElementException("Dự án không tồn tại."));
        Allocation saved = allocationRepository.save(Allocation.builder()
                .user(user).project(project).percent(req.getPercent())
                .startDate(req.getStartDate()).endDate(req.getEndDate()).role(req.getRole()).build());
        return toDto(saved);
    }

    @Transactional
    public void delete(UUID id) {
        if (!allocationRepository.existsById(id)) {
            throw new NoSuchElementException("Phân bổ không tồn tại.");
        }
        allocationRepository.deleteById(id);
    }

    /** Weekly utilization per active user, with approved leave subtracted from capacity. */
    @Transactional(readOnly = true)
    public UtilizationDto utilization(LocalDate from, int weekCount) {
        if (weekCount < 1 || weekCount > MAX_WEEKS) {
            throw new IllegalArgumentException("Số tuần phải từ 1 đến " + MAX_WEEKS + ".");
        }
        LocalDate first = from.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        List<LocalDate> weeks = new ArrayList<>();
        for (int i = 0; i < weekCount; i++) weeks.add(first.plusWeeks(i));
        LocalDate last = first.plusWeeks(weekCount).minusDays(1);

        List<Allocation> allocations = allocationRepository.findOverlapping(first, last);
        List<LeaveRequest> leaves = leaveRequestRepository
                .findApprovedOverlapping(first.atStartOfDay(), last.atTime(23, 59, 59));

        Map<UUID, List<Allocation>> allocByUser = new HashMap<>();
        for (Allocation a : allocations) allocByUser.computeIfAbsent(a.getUser().getId(), k -> new ArrayList<>()).add(a);
        Map<UUID, List<LeaveRequest>> leaveByUser = new HashMap<>();
        for (LeaveRequest l : leaves) leaveByUser.computeIfAbsent(l.getUser().getId(), k -> new ArrayList<>()).add(l);

        List<UtilizationDto.Row> rows = new ArrayList<>();
        for (User u : userRepository.findAll()) {
            if (!"ACTIVE".equals(u.getStatus())) continue;
            List<Allocation> mine = allocByUser.getOrDefault(u.getId(), List.of());
            List<LeaveRequest> myLeaves = leaveByUser.getOrDefault(u.getId(), List.of());
            List<UtilizationDto.Cell> cells = new ArrayList<>();
            for (LocalDate ws : weeks) {
                LocalDate we = ws.plusDays(6);
                int allocated = 0;
                List<String> projects = new ArrayList<>();
                for (Allocation a : mine) {
                    if (!a.getStartDate().isAfter(we) && !a.getEndDate().isBefore(ws)) {
                        allocated += a.getPercent();
                        projects.add(a.getProject().getProjectKey() + " " + a.getPercent() + "%");
                    }
                }
                int leaveDays = leaveWorkdays(myLeaves, ws, we);
                int capacity = Math.max(0, 100 - leaveDays * 20);
                cells.add(UtilizationDto.Cell.builder().weekStart(ws).allocatedPercent(allocated)
                        .capacityPercent(capacity).overbooked(allocated > capacity).projects(projects).build());
            }
            rows.add(UtilizationDto.Row.builder().userId(u.getId()).userName(u.getFullName())
                    .department(u.getDepartment() != null ? u.getDepartment().getName() : null)
                    .level(u.getLevel() != null ? u.getLevel().getName() : null)
                    .cells(cells).build());
        }
        rows.sort(Comparator.comparing(UtilizationDto.Row::getUserName));
        return UtilizationDto.builder().weeks(weeks).rows(rows).build();
    }

    private static final java.util.List<String> LEVELS = java.util.List.of("BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT");

    /**
     * Finds active people having a skill (case-insensitive substring) at or above {@code minLevel},
     * ordered by most free capacity over the next {@code weeks} weeks.
     */
    @Transactional(readOnly = true)
    public List<com.hdung7903.erp.modules.resource.dto.PersonDto> findPeople(String skill, String minLevel, int weeks) {
        if (skill == null || skill.isBlank()) throw new IllegalArgumentException("Cần nhập kỹ năng cần tìm.");
        int min = 0;
        if (minLevel != null && !minLevel.isBlank()) {
            min = LEVELS.indexOf(minLevel.trim().toUpperCase());
            if (min < 0) throw new IllegalArgumentException("Mức thành thạo không hợp lệ: " + minLevel);
        }
        String needle = skill.trim().toLowerCase();
        final int minIdx = min;
        Map<UUID, List<com.hdung7903.erp.modules.user.entity.UserSkill>> skillsByUser = new HashMap<>();
        for (var s : skillRepository.findAll()) {
            skillsByUser.computeIfAbsent(s.getUser().getId(), k -> new ArrayList<>()).add(s);
        }
        Set<UUID> matching = new HashSet<>();
        skillsByUser.forEach((uid, list) -> {
            if (list.stream().anyMatch(s -> s.getSkillName().toLowerCase().contains(needle)
                    && LEVELS.indexOf(s.getProficiencyLevel()) >= minIdx)) matching.add(uid);
        });
        List<com.hdung7903.erp.modules.resource.dto.PersonDto> result = new ArrayList<>();
        for (UtilizationDto.Row row : utilization(LocalDate.now(), weeks).getRows()) {
            if (!matching.contains(row.getUserId())) continue;
            int free = (int) Math.round(row.getCells().stream()
                    .mapToInt(c -> Math.max(0, c.getCapacityPercent() - c.getAllocatedPercent())).average().orElse(0));
            result.add(com.hdung7903.erp.modules.resource.dto.PersonDto.builder()
                    .userId(row.getUserId()).userName(row.getUserName())
                    .department(row.getDepartment()).level(row.getLevel())
                    .skills(skillsByUser.get(row.getUserId()).stream().map(s ->
                            com.hdung7903.erp.modules.resource.dto.PersonDto.Skill.builder()
                                    .name(s.getSkillName()).proficiency(s.getProficiencyLevel()).build()).toList())
                    .avgFreePercent(free)
                    .overbooked(row.getCells().stream().anyMatch(UtilizationDto.Cell::isOverbooked)).build());
        }
        result.sort(Comparator.comparingInt(com.hdung7903.erp.modules.resource.dto.PersonDto::getAvgFreePercent).reversed());
        return result;
    }

    private int leaveWorkdays(List<LeaveRequest> leaves, LocalDate ws, LocalDate we) {
        Set<LocalDate> days = new HashSet<>();
        for (LeaveRequest l : leaves) {
            LocalDate s = l.getStartDate().toLocalDate().isBefore(ws) ? ws : l.getStartDate().toLocalDate();
            LocalDate e = l.getEndDate().toLocalDate().isAfter(we) ? we : l.getEndDate().toLocalDate();
            for (LocalDate d = s; !d.isAfter(e); d = d.plusDays(1)) {
                if (d.getDayOfWeek() != DayOfWeek.SATURDAY && d.getDayOfWeek() != DayOfWeek.SUNDAY) days.add(d);
            }
        }
        return days.size();
    }

    private AllocationDto toDto(Allocation a) {
        return AllocationDto.builder().id(a.getId())
                .userId(a.getUser().getId()).userName(a.getUser().getFullName())
                .projectId(a.getProject().getId()).projectKey(a.getProject().getProjectKey())
                .projectName(a.getProject().getName()).percent(a.getPercent())
                .startDate(a.getStartDate()).endDate(a.getEndDate()).role(a.getRole()).build();
    }
}
