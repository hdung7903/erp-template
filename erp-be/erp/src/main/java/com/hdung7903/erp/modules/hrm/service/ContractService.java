package com.hdung7903.erp.modules.hrm.service;

import com.hdung7903.erp.modules.hrm.dto.ContractDto;
import com.hdung7903.erp.modules.hrm.dto.CreateContractRequest;
import com.hdung7903.erp.modules.hrm.entity.Contract;
import com.hdung7903.erp.modules.hrm.repository.ContractRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ContractService {

    private static final tools.jackson.databind.json.JsonMapper JSON = tools.jackson.databind.json.JsonMapper.builder().build();

    private final ContractRepository contractRepository;
    private final UserRepository userRepository;

    @Transactional
    public ContractDto createContract(CreateContractRequest request) {
        log.info("Creating labor contract: {} for user: {}", request.getContractCode(), request.getUserId());

        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhân viên với ID cung cấp"));

        // --- BLLĐ 2019: Probation Compliance Checks ---
        if ("PROBATION".equalsIgnoreCase(request.getContractType())) {
            if (request.getEndDate() == null) {
                throw new IllegalArgumentException("Hợp đồng thử việc bắt buộc phải có ngày kết thúc");
            }
            long probationDays = ChronoUnit.DAYS.between(request.getStartDate(), request.getEndDate());
            if (probationDays > 60) { // Article 25 BLLĐ 2019
                throw new IllegalArgumentException("Thời gian thử việc cho nhân sự chuyên môn không được vượt quá 60 ngày. (Số ngày nhập: " + probationDays + " ngày)");
            }

            if (request.getOfficialSalaryRef() != null) {
                BigDecimal minProbationSalary = request.getOfficialSalaryRef().multiply(new BigDecimal("0.85"));
                if (request.getBasicSalary().compareTo(minProbationSalary) < 0) { // Article 26 BLLĐ 2019
                    throw new IllegalArgumentException("Lương thử việc phải đạt ít nhất 85% lương chính thức. (Lương tối thiểu yêu cầu: " + 
                            minProbationSalary.setScale(0, RoundingMode.HALF_UP) + " VND)");
                }
            }
        }

        // --- BLLĐ 2019: Limit of Consecutive Fixed-Term Contracts Check ---
        List<Contract> userContracts = contractRepository.findByUserId(request.getUserId());
        long fixedTermCount = userContracts.stream()
                .filter(c -> "FIXED_TERM".equalsIgnoreCase(c.getContractType()))
                .count();

        if (fixedTermCount >= 2 && "FIXED_TERM".equalsIgnoreCase(request.getContractType())) { // Article 20 BLLĐ 2019
            throw new IllegalArgumentException("Đã ký tối đa 2 lần hợp đồng xác định thời hạn. Theo Điều 20 Bộ luật Lao động 2019, hợp đồng tiếp theo bắt buộc phải là hợp đồng không xác định thời hạn (PERMANENT).");
        }

        Contract contract = Contract.builder()
                .user(user)
                .contractCode(request.getContractCode().trim())
                .contractType(request.getContractType().toUpperCase())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .basicSalary(request.getBasicSalary())
                .allowances(allowancesJson(request.getAllowances()))
                .insuranceInfo(request.getInsuranceInfo())
                .salaryEffectiveDate(request.getStartDate()) // Effective immediately by default
                .status("ACTIVE")
                .build();

        Contract savedContract = contractRepository.save(contract);
        return mapToContractDto(savedContract);
    }

    @Transactional(readOnly = true)
    public List<ContractDto> getContracts(String status) {
        List<Contract> contracts;

        if ("EXPIRING_SOON".equalsIgnoreCase(status)) {
            LocalDate today = LocalDate.now();
            LocalDate limitDate = today.plusDays(30);
            contracts = contractRepository.findByStatus("ACTIVE").stream()
                    .filter(c -> c.getEndDate() != null && 
                            !c.getEndDate().isBefore(today) && 
                            !c.getEndDate().isAfter(limitDate))
                    .collect(Collectors.toList());
        } else if (status != null && !status.trim().isEmpty()) {
            contracts = contractRepository.findByStatus(status.toUpperCase());
        } else {
            contracts = contractRepository.findAll();
        }

        return contracts.stream().map(this::mapToContractDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ContractDto> getContractsByUserId(UUID userId) {
        List<Contract> contracts = contractRepository.findByUserId(userId);
        return contracts.stream().map(this::mapToContractDto).collect(Collectors.toList());
    }

    /**
     * The allowances column is JSONB: blank means none, anything else must be valid JSON, otherwise
     * PostgreSQL rejects the insert and the client gets a 500 instead of a validation error.
     */
    static String allowancesJson(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            JSON.readTree(raw);
        } catch (RuntimeException e) {
            throw new IllegalArgumentException("Phụ cấp phải là JSON hợp lệ, ví dụ {\"mealAllowance\": 730000}.");
        }
        return raw.trim();
    }

    private ContractDto mapToContractDto(Contract contract) {
        return ContractDto.builder()
                .id(contract.getId())
                .userId(contract.getUser().getId())
                .employeeName(contract.getUser().getFullName())
                .contractCode(contract.getContractCode())
                .contractType(contract.getContractType())
                .startDate(contract.getStartDate())
                .endDate(contract.getEndDate())
                .basicSalary(contract.getBasicSalary())
                .allowances(contract.getAllowances())
                .insuranceInfo(contract.getInsuranceInfo())
                .salaryEffectiveDate(contract.getSalaryEffectiveDate())
                .status(contract.getStatus())
                .build();
    }
}
