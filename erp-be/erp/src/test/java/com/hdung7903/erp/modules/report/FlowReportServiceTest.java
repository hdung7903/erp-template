package com.hdung7903.erp.modules.report;

import com.hdung7903.erp.modules.issue.entity.Issue;
import com.hdung7903.erp.modules.issue.entity.IssueStatusHistory;
import com.hdung7903.erp.modules.issue.repository.IssueStatusHistoryRepository;
import com.hdung7903.erp.modules.report.dto.CumulativeFlowDto;
import com.hdung7903.erp.modules.report.dto.CycleTimeDto;
import com.hdung7903.erp.modules.report.service.FlowReportService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FlowReportServiceTest {

    static final LocalDate TODAY = LocalDate.of(2030, 1, 31);

    @Mock IssueStatusHistoryRepository repo;
    @InjectMocks FlowReportService service;

    private IssueStatusHistory h(Issue i, String from, String to, LocalDateTime at) {
        return IssueStatusHistory.builder().issue(i).fromStatus(from).toStatus(to).changedAt(at).build();
    }

    private Issue issue(String key) {
        return Issue.builder().id(UUID.randomUUID()).issueKey(key).title("T").issueType("STORY").build();
    }

    @Test
    void cumulativeFlowReplaysHistoryPerDay() {
        Issue a = issue("HDW-1");
        UUID p = UUID.randomUUID();
        LocalDateTime d28 = TODAY.minusDays(3).atTime(10, 0);
        when(repo.findByProject(p)).thenReturn(List.of(
                h(a, null, "TODO", d28),
                h(a, "TODO", "IN_PROGRESS", d28.plusDays(1)),
                h(a, "IN_PROGRESS", "DONE", d28.plusDays(2))));

        CumulativeFlowDto cfd = service.cumulativeFlow(p, 7, TODAY);

        assertEquals(7, cfd.getPoints().size());
        var byDate = cfd.getPoints().stream().collect(java.util.stream.Collectors.toMap(CumulativeFlowDto.Point::getDate, x -> x));
        assertEquals(0, byDate.get(TODAY.minusDays(4).toString()).getCounts().values().stream().mapToInt(Integer::intValue).sum());
        assertEquals(1, byDate.get(TODAY.minusDays(3).toString()).getCounts().get("TODO"));
        assertEquals(1, byDate.get(TODAY.minusDays(2).toString()).getCounts().get("IN_PROGRESS"));
        assertEquals(1, byDate.get(TODAY.toString()).getCounts().get("DONE"));
    }

    @Test
    void cycleAndLeadTimeUseFirstInProgressAndCreation() {
        Issue a = issue("HDW-1");
        Issue b = issue("HDW-2");
        Issue open = issue("HDW-3");
        UUID p = UUID.randomUUID();
        LocalDateTime t0 = TODAY.minusDays(10).atStartOfDay();
        when(repo.findByProject(p)).thenReturn(List.of(
                h(a, null, "TODO", t0), h(a, "TODO", "IN_PROGRESS", t0.plusDays(2)), h(a, "IN_PROGRESS", "DONE", t0.plusDays(6)),
                h(b, null, "TODO", t0), h(b, "TODO", "IN_PROGRESS", t0.plusDays(1)), h(b, "IN_PROGRESS", "DONE", t0.plusDays(3)),
                h(open, null, "TODO", t0), h(open, "TODO", "IN_PROGRESS", t0.plusDays(1))));

        CycleTimeDto dto = service.cycleTime(p, 30, TODAY);

        assertEquals(2, dto.getCompletedCount());
        assertEquals(3.0, dto.getCycleTime().getAverage());   // (4 + 2) / 2
        assertEquals(2.0, dto.getCycleTime().getMedian());    // nearest-rank
        assertEquals(4.5, dto.getLeadTime().getAverage());    // (6 + 3) / 2
        assertEquals(2, dto.getThroughput().stream().mapToInt(CycleTimeDto.WeeklyThroughput::getCompleted).sum());
    }

    @Test
    void reopenedIssueIsNotCountedAsDone() {
        Issue a = issue("HDW-1");
        UUID p = UUID.randomUUID();
        LocalDateTime t0 = TODAY.minusDays(5).atStartOfDay();
        when(repo.findByProject(p)).thenReturn(List.of(
                h(a, null, "TODO", t0), h(a, "TODO", "DONE", t0.plusDays(1)), h(a, "DONE", "IN_PROGRESS", t0.plusDays(2))));
        assertEquals(0, service.cycleTime(p, 30, TODAY).getCompletedCount());
    }

    @Test
    void emptyStatsWhenNothingCompleted() {
        UUID p = UUID.randomUUID();
        when(repo.findByProject(p)).thenReturn(List.of());
        CycleTimeDto dto = service.cycleTime(p, 30, TODAY);
        assertNull(dto.getCycleTime().getAverage());
        assertTrue(dto.getItems().isEmpty());
    }
}
