package com.hdung7903.erp.modules.billing;

import com.hdung7903.erp.modules.billing.dto.CreateMilestoneRequest;
import com.hdung7903.erp.modules.billing.dto.ProfitabilityDto;
import com.hdung7903.erp.modules.billing.entity.Client;
import com.hdung7903.erp.modules.billing.entity.ClientContract;
import com.hdung7903.erp.modules.billing.entity.ContractMilestone;
import com.hdung7903.erp.modules.billing.repository.ClientContractRepository;
import com.hdung7903.erp.modules.billing.repository.ClientRepository;
import com.hdung7903.erp.modules.billing.repository.ContractMilestoneRepository;
import com.hdung7903.erp.modules.billing.service.BillingService;
import com.hdung7903.erp.modules.billing.service.ExchangeRateService;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.worklog.repository.WorkLogRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BillingServiceTest {

    @Mock ClientRepository clientRepository;
    @Mock ClientContractRepository contractRepository;
    @Mock ContractMilestoneRepository milestoneRepository;
    @Mock ProjectRepository projectRepository;
    @Mock WorkLogRepository workLogRepository;
    @Mock ExchangeRateService exchangeRateService;
    @InjectMocks BillingService service;

    Client client;
    Project project;

    @BeforeEach
    void setUp() {
        client = Client.builder().id(UUID.randomUUID()).name("Acme").build();
        project = Project.builder().id(UUID.randomUUID()).projectKey("ACM").name("Shop").build();
    }

    private ClientContract contract(String type, BigDecimal fixed, BigDecimal rate) {
        return ClientContract.builder().id(UUID.randomUUID()).client(client).project(project).name("C")
                .contractType(type).fixedValue(fixed).hourlyRate(rate).build();
    }

    @Test
    void fixedPriceRevenueCountsInvoicedAndPaidOnly() {
        ClientContract c = contract("FIXED_PRICE", BigDecimal.valueOf(100_000_000), null);
        when(contractRepository.search(null, null)).thenReturn(List.of(c));
        when(milestoneRepository.findByContractIdOrderByDueDateAsc(c.getId())).thenReturn(List.of(
                ContractMilestone.builder().amount(BigDecimal.valueOf(30_000_000)).status("PAID").build(),
                ContractMilestone.builder().amount(BigDecimal.valueOf(40_000_000)).status("INVOICED").build(),
                ContractMilestone.builder().amount(BigDecimal.valueOf(30_000_000)).status("PLANNED").build()));
        when(workLogRepository.sumHoursByProject(project.getId())).thenReturn(BigDecimal.valueOf(100));
        when(workLogRepository.sumCostByProject(project.getId())).thenReturn(BigDecimal.valueOf(20_000_000));

        ProfitabilityDto p = service.profitability().get(0);

        assertEquals(0, BigDecimal.valueOf(70_000_000).compareTo(p.getRevenue()));
        assertEquals(0, BigDecimal.valueOf(40_000_000).compareTo(p.getOutstanding()));
        assertEquals(0, BigDecimal.valueOf(50_000_000).compareTo(p.getMargin()));
        assertEquals(0, new BigDecimal("71.4").compareTo(p.getMarginPercent()));
    }

    @Test
    void timeAndMaterialsRevenueIsHoursTimesRate() {
        ClientContract c = contract("TIME_MATERIALS", null, BigDecimal.valueOf(400_000));
        when(contractRepository.search(null, null)).thenReturn(List.of(c));
        when(workLogRepository.sumHoursByProject(project.getId())).thenReturn(BigDecimal.valueOf(50));
        when(workLogRepository.sumCostByProject(project.getId())).thenReturn(BigDecimal.valueOf(25_000_000));

        ProfitabilityDto p = service.profitability().get(0);

        assertEquals(0, BigDecimal.valueOf(20_000_000).compareTo(p.getRevenue()));
        assertEquals(0, BigDecimal.valueOf(-5_000_000).compareTo(p.getMargin()));
    }

    @Test
    void noRevenueGivesNullMarginPercent() {
        ClientContract c = contract("FIXED_PRICE", BigDecimal.TEN, null);
        when(contractRepository.search(null, null)).thenReturn(List.of(c));
        when(milestoneRepository.findByContractIdOrderByDueDateAsc(c.getId())).thenReturn(List.of());
        when(workLogRepository.sumHoursByProject(project.getId())).thenReturn(BigDecimal.ZERO);
        when(workLogRepository.sumCostByProject(project.getId())).thenReturn(BigDecimal.ZERO);

        assertNull(service.profitability().get(0).getMarginPercent());
    }

    @Test
    void milestoneRulesAreEnforced() {
        ClientContract fixed = contract("FIXED_PRICE", BigDecimal.valueOf(100), null);
        when(contractRepository.findById(fixed.getId())).thenReturn(Optional.of(fixed));
        when(milestoneRepository.findByContractIdOrderByDueDateAsc(fixed.getId())).thenReturn(List.of(
                ContractMilestone.builder().amount(BigDecimal.valueOf(80)).build()));
        CreateMilestoneRequest over = new CreateMilestoneRequest();
        over.setName("m");
        over.setAmount(BigDecimal.valueOf(30));
        assertThrows(IllegalArgumentException.class, () -> service.addMilestone(fixed.getId(), over));

        ClientContract tm = contract("TIME_MATERIALS", null, BigDecimal.ONE);
        when(contractRepository.findById(tm.getId())).thenReturn(Optional.of(tm));
        assertThrows(IllegalArgumentException.class, () -> service.addMilestone(tm.getId(), over));
        assertThrows(IllegalArgumentException.class, () -> service.updateMilestoneStatus(UUID.randomUUID(), "BOGUS"));
    }

    @Test
    void clientWithContractsCannotBeDeleted() {
        UUID id = client.getId();
        when(clientRepository.existsById(id)).thenReturn(true);
        when(contractRepository.existsByClientId(id)).thenReturn(true);
        assertThrows(IllegalStateException.class, () -> service.deleteClient(id));
    }

    @Test
    void foreignCurrencyContractIsConvertedWithRateOnMilestoneDueDate() {
        ClientContract c = contract("FIXED_PRICE", BigDecimal.valueOf(10_000), null);
        c.setCurrency("USD");
        LocalDate due = LocalDate.of(2026, 3, 1);
        when(contractRepository.search(null, null)).thenReturn(List.of(c));
        when(milestoneRepository.findByContractIdOrderByDueDateAsc(c.getId())).thenReturn(List.of(
                ContractMilestone.builder().amount(BigDecimal.valueOf(1_000)).status("PAID").dueDate(due).build()));
        when(exchangeRateService.rateOnOrBefore("USD", due)).thenReturn(Optional.of(BigDecimal.valueOf(25_000)));
        when(exchangeRateService.rateOnOrBefore(eq("USD"), eq(LocalDate.now()))).thenReturn(Optional.of(BigDecimal.valueOf(26_000)));
        when(workLogRepository.sumHoursByProject(project.getId())).thenReturn(BigDecimal.TEN);
        when(workLogRepository.sumCostByProject(project.getId())).thenReturn(BigDecimal.valueOf(5_000_000));

        ProfitabilityDto p = service.profitability().get(0);

        assertFalse(p.isRateMissing());
        assertEquals("VND", p.getCurrency());
        assertEquals(0, BigDecimal.valueOf(25_000_000).compareTo(p.getRevenue()));
        assertEquals(0, BigDecimal.valueOf(20_000_000).compareTo(p.getMargin()));
        assertEquals(0, BigDecimal.valueOf(260_000_000).compareTo(p.getContractValue()));
    }

    @Test
    void missingRateFlagsProjectInsteadOfSummingMixedUnits() {
        ClientContract c = contract("TIME_MATERIALS", null, BigDecimal.valueOf(50));
        c.setCurrency("EUR");
        when(contractRepository.search(null, null)).thenReturn(List.of(c));
        when(workLogRepository.sumHoursByProjectGroupByDate(project.getId()))
                .thenReturn(java.util.Collections.singletonList(new Object[]{LocalDate.of(2026, 2, 2), BigDecimal.TEN}));
        when(exchangeRateService.rateOnOrBefore(eq("EUR"), any())).thenReturn(Optional.empty());
        when(workLogRepository.sumHoursByProject(project.getId())).thenReturn(BigDecimal.TEN);
        when(workLogRepository.sumCostByProject(project.getId())).thenReturn(BigDecimal.valueOf(5_000_000));

        ProfitabilityDto p = service.profitability().get(0);

        assertTrue(p.isRateMissing());
        assertTrue(p.getRateWarning().contains("EUR"));
        assertNull(p.getRevenue());
        assertNull(p.getMargin());
        assertNull(p.getMarginPercent());
        assertEquals(0, BigDecimal.valueOf(5_000_000).compareTo(p.getCost()));
    }

    @Test
    void timeAndMaterialsForeignCurrencyUsesRateOfEachWorkDate() {
        ClientContract c = contract("TIME_MATERIALS", null, BigDecimal.valueOf(50));
        c.setCurrency("USD");
        LocalDate d1 = LocalDate.of(2026, 1, 5), d2 = LocalDate.of(2026, 2, 5);
        when(contractRepository.search(null, null)).thenReturn(List.of(c));
        when(workLogRepository.sumHoursByProjectGroupByDate(project.getId())).thenReturn(List.of(
                new Object[]{d1, BigDecimal.valueOf(10)}, new Object[]{d2, BigDecimal.valueOf(20)}));
        when(exchangeRateService.rateOnOrBefore("USD", d1)).thenReturn(Optional.of(BigDecimal.valueOf(24_000)));
        when(exchangeRateService.rateOnOrBefore("USD", d2)).thenReturn(Optional.of(BigDecimal.valueOf(25_000)));
        when(workLogRepository.sumHoursByProject(project.getId())).thenReturn(BigDecimal.valueOf(30));
        when(workLogRepository.sumCostByProject(project.getId())).thenReturn(BigDecimal.valueOf(1_000_000));

        ProfitabilityDto p = service.profitability().get(0);

        assertFalse(p.isRateMissing());
        // 10h*50*24000 + 20h*50*25000 = 12,000,000 + 25,000,000
        assertEquals(0, BigDecimal.valueOf(37_000_000).compareTo(p.getRevenue()));
        assertEquals(0, BigDecimal.valueOf(36_000_000).compareTo(p.getMargin()));
    }

    @Test
    void timeAndMaterialsMissingRateOnOneDayFlagsThatDate() {
        ClientContract c = contract("TIME_MATERIALS", null, BigDecimal.valueOf(50));
        c.setCurrency("USD");
        LocalDate d1 = LocalDate.of(2026, 1, 5), d2 = LocalDate.of(2025, 12, 1);
        when(contractRepository.search(null, null)).thenReturn(List.of(c));
        when(workLogRepository.sumHoursByProjectGroupByDate(project.getId())).thenReturn(List.of(
                new Object[]{d1, BigDecimal.TEN}, new Object[]{d2, BigDecimal.TEN}));
        when(exchangeRateService.rateOnOrBefore("USD", d1)).thenReturn(Optional.of(BigDecimal.valueOf(24_000)));
        when(exchangeRateService.rateOnOrBefore("USD", d2)).thenReturn(Optional.empty());
        when(workLogRepository.sumHoursByProject(project.getId())).thenReturn(BigDecimal.valueOf(20));
        when(workLogRepository.sumCostByProject(project.getId())).thenReturn(BigDecimal.ZERO);

        ProfitabilityDto p = service.profitability().get(0);

        assertTrue(p.isRateMissing());
        assertTrue(p.getRateWarning().contains("2025-12-01"));
        assertNull(p.getRevenue());
    }
}
