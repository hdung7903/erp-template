package com.hdung7903.erp.modules.dashboard.service;

import com.hdung7903.erp.modules.dashboard.dto.DashboardSummaryDto;
import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.hrm.repository.LeaveRequestRepository;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private static final String DONE = "DONE";

    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final IssueRepository issueRepository;

    private int points(Issue issue) {
        return issue.getStoryPoints() != null ? issue.getStoryPoints() : 0;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryDto getSummary() {
        long activeEmployees = userRepository.countByStatus("ACTIVE");
        long totalProjects = projectRepository.count();
        long pendingLeaves = leaveRequestRepository.findByStatus("PENDING").size();

        List<Issue> allIssues = issueRepository.findAll();

        int totalPoints = allIssues.stream().mapToInt(this::points).sum();
        int completedPoints = allIssues.stream()
                .filter(i -> DONE.equals(i.getStatus()))
                .mapToInt(this::points)
                .sum();
        double completionRate = totalPoints > 0
                ? Math.round((double) completedPoints / totalPoints * 1000.0) / 10.0
                : 0.0;

        // Velocity for the last 6 months based on DONE issues' updatedAt
        List<DashboardSummaryDto.VelocityMonth> velocity = new ArrayList<>();
        YearMonth current = YearMonth.from(LocalDate.now());
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = current.minusMonths(i);
            int monthPoints = 0;
            int monthTasks = 0;
            for (Issue issue : allIssues) {
                if (DONE.equals(issue.getStatus()) && issue.getUpdatedAt() != null
                        && YearMonth.from(issue.getUpdatedAt()).equals(ym)) {
                    monthPoints += points(issue);
                    monthTasks++;
                }
            }
            velocity.add(DashboardSummaryDto.VelocityMonth.builder()
                    .month("T" + ym.getMonthValue())
                    .storyPoints(monthPoints)
                    .taskCompleted(monthTasks)
                    .build());
        }

        return DashboardSummaryDto.builder()
                .activeEmployees(activeEmployees)
                .totalProjects(totalProjects)
                .pendingLeaves(pendingLeaves)
                .sprintCompletionRate(completionRate)
                .velocity(velocity)
                .build();
    }
}
