package com.hdung7903.erp.modules.billing.service;

import com.hdung7903.erp.modules.billing.dto.*;
import com.hdung7903.erp.modules.billing.entity.Client;
import com.hdung7903.erp.modules.billing.entity.ClientContract;
import com.hdung7903.erp.modules.billing.entity.ContractMilestone;
import com.hdung7903.erp.modules.billing.entity.ExchangeRate;
import com.hdung7903.erp.modules.billing.repository.ClientContractRepository;
import com.hdung7903.erp.modules.billing.repository.ClientRepository;
import com.hdung7903.erp.modules.billing.repository.ContractMilestoneRepository;
import com.hdung7903.erp.modules.project.entity.Project;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.worklog.repository.WorkLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
public class BillingService {

    private static final Set<String> MILESTONE_STATUSES = Set.of("PLANNED", "INVOICED", "PAID");

    private final ClientRepository clientRepository;
    private final ClientContractRepository contractRepository;
    private final ContractMilestoneRepository milestoneRepository;
    private final ProjectRepository projectRepository;
    private final WorkLogRepository workLogRepository;
    private final ExchangeRateService exchangeRateService;

    // ---- Clients ----

    @Transactional(readOnly = true)
    public List<ClientDto> listClients() {
        Map<UUID, Integer> counts = new HashMap<>();
        for (ClientContract c : contractRepository.search(null, null)) counts.merge(c.getClient().getId(), 1, Integer::sum);
        return clientRepository.findAll().stream()
                .sorted(Comparator.comparing(Client::getName, String.CASE_INSENSITIVE_ORDER))
                .map(c -> toDto(c, counts.getOrDefault(c.getId(), 0))).toList();
    }

    @Transactional
    public ClientDto createClient(ClientRequest req) {
        Client c = Client.builder().build();
        apply(c, req);
        return toDto(clientRepository.save(c), 0);
    }

    @Transactional
    public ClientDto updateClient(UUID id, ClientRequest req) {
        Client c = clientRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Khách hàng không tồn tại."));
        apply(c, req);
        return toDto(clientRepository.save(c), 0);
    }

    @Transactional
    public void deleteClient(UUID id) {
        if (!clientRepository.existsById(id)) throw new NoSuchElementException("Khách hàng không tồn tại.");
        if (contractRepository.existsByClientId(id)) {
            throw new IllegalStateException("Khách hàng còn hợp đồng, không thể xoá.");
        }
        clientRepository.deleteById(id);
    }

    // ---- Contracts ----

    @Transactional(readOnly = true)
    public List<ContractDto> listContracts(UUID clientId, UUID projectId) {
        return contractRepository.search(clientId, projectId).stream().map(this::toDto).toList();
    }

    @Transactional
    public ContractDto createContract(CreateContractRequest req) {
        Client client = clientRepository.findById(req.getClientId())
                .orElseThrow(() -> new NoSuchElementException("Khách hàng không tồn tại."));
        Project project = projectRepository.findById(req.getProjectId())
                .orElseThrow(() -> new NoSuchElementException("Dự án không tồn tại."));
        boolean fixed = ClientContract.FIXED_PRICE.equals(req.getContractType());
        if (fixed && req.getFixedValue() == null) {
            throw new IllegalArgumentException("Hợp đồng trọn gói cần giá trị hợp đồng.");
        }
        if (!fixed && req.getHourlyRate() == null) {
            throw new IllegalArgumentException("Hợp đồng T&M cần đơn giá theo giờ.");
        }
        if (req.getStartDate() != null && req.getEndDate() != null && req.getEndDate().isBefore(req.getStartDate())) {
            throw new IllegalArgumentException("Ngày kết thúc phải sau ngày bắt đầu.");
        }
        ClientContract saved = contractRepository.save(ClientContract.builder()
                .client(client).project(project).name(req.getName()).contractType(req.getContractType())
                .currency(req.getCurrency() == null || req.getCurrency().isBlank() ? "VND" : req.getCurrency().trim().toUpperCase())
                .fixedValue(fixed ? req.getFixedValue() : null).hourlyRate(fixed ? null : req.getHourlyRate())
                .startDate(req.getStartDate()).endDate(req.getEndDate()).build());
        return toDto(saved);
    }

    @Transactional
    public void deleteContract(UUID id) {
        if (!contractRepository.existsById(id)) throw new NoSuchElementException("Hợp đồng không tồn tại.");
        contractRepository.deleteById(id);
    }

    // ---- Milestones ----

    @Transactional
    public ContractDto addMilestone(UUID contractId, CreateMilestoneRequest req) {
        ClientContract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new NoSuchElementException("Hợp đồng không tồn tại."));
        if (!ClientContract.FIXED_PRICE.equals(contract.getContractType())) {
            throw new IllegalArgumentException("Chỉ hợp đồng trọn gói mới có milestone.");
        }
        BigDecimal existing = milestoneRepository.findByContractIdOrderByDueDateAsc(contractId).stream()
                .map(ContractMilestone::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (contract.getFixedValue() != null && existing.add(req.getAmount()).compareTo(contract.getFixedValue()) > 0) {
            throw new IllegalArgumentException("Tổng milestone vượt giá trị hợp đồng.");
        }
        milestoneRepository.save(ContractMilestone.builder().contract(contract).name(req.getName())
                .amount(req.getAmount()).dueDate(req.getDueDate()).build());
        return toDto(contract);
    }

    @Transactional
    public void updateMilestoneStatus(UUID milestoneId, String status) {
        if (!MILESTONE_STATUSES.contains(status)) {
            throw new IllegalArgumentException("Trạng thái milestone không hợp lệ: " + status);
        }
        ContractMilestone m = milestoneRepository.findById(milestoneId)
                .orElseThrow(() -> new NoSuchElementException("Milestone không tồn tại."));
        m.setStatus(status);
        milestoneRepository.save(m);
    }

    @Transactional
    public void deleteMilestone(UUID milestoneId) {
        if (!milestoneRepository.existsById(milestoneId)) throw new NoSuchElementException("Milestone không tồn tại.");
        milestoneRepository.deleteById(milestoneId);
    }

    // ---- Profitability ----

    @Transactional(readOnly = true)
    public List<ProfitabilityDto> profitability() {
        Map<UUID, List<ClientContract>> byProject = new LinkedHashMap<>();
        for (ClientContract c : contractRepository.search(null, null)) {
            if ("ACTIVE".equals(c.getStatus())) byProject.computeIfAbsent(c.getProject().getId(), k -> new ArrayList<>()).add(c);
        }
        List<ProfitabilityDto> result = new ArrayList<>();
        for (List<ClientContract> contracts : byProject.values()) {
            Project p = contracts.get(0).getProject();
            BigDecimal hours = workLogRepository.sumHoursByProject(p.getId());
            BigDecimal cost = workLogRepository.sumCostByProject(p.getId()).setScale(0, RoundingMode.HALF_UP);
            BigDecimal revenue = BigDecimal.ZERO, outstanding = BigDecimal.ZERO, value = BigDecimal.ZERO;
            Set<String> types = new LinkedHashSet<>();
            Set<String> clients = new LinkedHashSet<>();
            Set<String> missing = new LinkedHashSet<>();
            LocalDate today = LocalDate.now();
            for (ClientContract c : contracts) {
                types.add(c.getContractType());
                clients.add(c.getClient().getName());
                String cur = c.getCurrency() == null ? "VND" : c.getCurrency().trim();
                if (ClientContract.FIXED_PRICE.equals(c.getContractType())) {
                    value = value.add(convert(nz(c.getFixedValue()), cur, today, missing));
                    for (ContractMilestone m : milestoneRepository.findByContractIdOrderByDueDateAsc(c.getId())) {
                        if ("PLANNED".equals(m.getStatus())) continue;
                        BigDecimal vnd = convert(m.getAmount(), cur, m.getDueDate() != null ? m.getDueDate() : today, missing);
                        revenue = revenue.add(vnd);
                        if ("INVOICED".equals(m.getStatus())) outstanding = outstanding.add(vnd);
                    }
                } else {
                    BigDecimal rate = nz(c.getHourlyRate());
                    if (ExchangeRate.REPORTING_CURRENCY.equals(cur)) {
                        revenue = revenue.add(hours.multiply(rate));
                    } else {
                        // each day's hours are converted at the rate in force on that work date
                        for (Object[] row : workLogRepository.sumHoursByProjectGroupByDate(p.getId())) {
                            revenue = revenue.add(convert(((BigDecimal) row[1]).multiply(rate), cur, (LocalDate) row[0], missing));
                        }
                    }
                }
            }
            boolean rateMissing = !missing.isEmpty();
            String warning = rateMissing ? "Thiếu tỷ giá quy đổi sang VND: " + String.join(", ", missing)
                    + ". Thêm tỷ giá ở tab Tỷ giá để tính doanh thu và lợi nhuận." : null;
            BigDecimal margin = null, pct = null;
            if (rateMissing) {
                revenue = null;
                outstanding = null;
                value = null;
            } else {
                revenue = revenue.setScale(0, RoundingMode.HALF_UP);
                outstanding = outstanding.setScale(0, RoundingMode.HALF_UP);
                value = value.setScale(0, RoundingMode.HALF_UP);
                margin = revenue.subtract(cost);
                pct = revenue.signum() == 0 ? null
                        : margin.multiply(BigDecimal.valueOf(100)).divide(revenue, 1, RoundingMode.HALF_UP);
            }
            result.add(ProfitabilityDto.builder().projectId(p.getId()).projectKey(p.getProjectKey())
                    .projectName(p.getName()).clientName(String.join(", ", clients))
                    .contractType(String.join("+", types)).contractValue(value).revenue(revenue)
                    .outstanding(outstanding).hours(hours).cost(cost).margin(margin).marginPercent(pct)
                    .currency("VND").rateMissing(rateMissing).rateWarning(warning).build());
        }
        result.sort(Comparator.comparing(ProfitabilityDto::getProjectKey));
        return result;
    }

    /** Converts to VND at the latest rate on/before {@code date}; records the currency in {@code missing} when none exists. */
    private BigDecimal convert(BigDecimal amount, String currency, LocalDate date, Set<String> missing) {
        if (ExchangeRate.REPORTING_CURRENCY.equals(currency)) return amount;
        return exchangeRateService.rateOnOrBefore(currency, date)
                .map(amount::multiply)
                .orElseGet(() -> {
                    missing.add(currency + " (≤ " + date + ")");
                    return BigDecimal.ZERO;
                });
    }

    // ---- mapping ----

    private static BigDecimal nz(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }

    private void apply(Client c, ClientRequest r) {
        c.setName(r.getName());
        c.setContactPerson(r.getContactPerson());
        c.setEmail(r.getEmail());
        c.setPhone(r.getPhone());
        c.setTaxCode(r.getTaxCode());
        c.setAddress(r.getAddress());
    }

    private ClientDto toDto(Client c, int contractCount) {
        return ClientDto.builder().id(c.getId()).name(c.getName()).contactPerson(c.getContactPerson())
                .email(c.getEmail()).phone(c.getPhone()).taxCode(c.getTaxCode()).address(c.getAddress())
                .contractCount(contractCount).build();
    }

    private ContractDto toDto(ClientContract c) {
        return ContractDto.builder().id(c.getId()).clientId(c.getClient().getId()).clientName(c.getClient().getName())
                .projectId(c.getProject().getId()).projectKey(c.getProject().getProjectKey()).name(c.getName())
                .contractType(c.getContractType()).currency(c.getCurrency()).fixedValue(c.getFixedValue()).hourlyRate(c.getHourlyRate())
                .startDate(c.getStartDate()).endDate(c.getEndDate()).status(c.getStatus())
                .milestones(milestoneRepository.findByContractIdOrderByDueDateAsc(c.getId()).stream()
                        .map(m -> ContractDto.MilestoneDto.builder().id(m.getId()).name(m.getName())
                                .amount(m.getAmount()).dueDate(m.getDueDate()).status(m.getStatus()).build()).toList())
                .build();
    }
}
