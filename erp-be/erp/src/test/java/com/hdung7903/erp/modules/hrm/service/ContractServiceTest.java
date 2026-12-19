package com.hdung7903.erp.modules.hrm.service;

import com.hdung7903.erp.modules.hrm.dto.ContractDto;
import com.hdung7903.erp.modules.hrm.dto.CreateContractRequest;
import com.hdung7903.erp.modules.hrm.entity.Contract;
import com.hdung7903.erp.modules.hrm.repository.ContractRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ContractServiceTest {

    @Mock ContractRepository contractRepository;
    @Mock UserRepository userRepository;
    @InjectMocks ContractService service;

    User user;

    @BeforeEach
    void setUp() {
        user = User.builder().id(UUID.randomUUID()).fullName("An Nguyen").email("an@x.io").build();
    }

    private CreateContractRequest.CreateContractRequestBuilder req(String type) {
        return CreateContractRequest.builder().userId(user.getId()).contractCode(" HD-1 ").contractType(type)
                .startDate(LocalDate.of(2026, 1, 1)).basicSalary(new BigDecimal("10000000"));
    }

    private Contract contract(String type, String status, LocalDate end) {
        return Contract.builder().id(UUID.randomUUID()).user(user).contractCode("C").contractType(type)
                .status(status).startDate(LocalDate.of(2025, 1, 1)).endDate(end).basicSalary(BigDecimal.TEN).build();
    }

    @Test
    void unknownUserRejected() {
        when(userRepository.findById(user.getId())).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> service.createContract(req("PERMANENT").build()));
    }

    @Test
    void probationRequiresEndDate() {
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        assertThrows(IllegalArgumentException.class, () -> service.createContract(req("PROBATION").build()));
    }

    @Test
    void probationOver60DaysRejected() {
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        var r = req("PROBATION").endDate(LocalDate.of(2026, 1, 1).plusDays(61)).build();
        assertThrows(IllegalArgumentException.class, () -> service.createContract(r));
    }

    @Test
    void probationSalaryBelow85PercentRejected() {
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        var r = req("PROBATION").endDate(LocalDate.of(2026, 1, 1).plusDays(60))
                .officialSalaryRef(new BigDecimal("20000000")).build();
        assertThrows(IllegalArgumentException.class, () -> service.createContract(r));
    }

    @Test
    void validProbationAtExactly85PercentIsCreatedActive() {
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        when(contractRepository.findByUserId(user.getId())).thenReturn(List.of());
        when(contractRepository.save(any(Contract.class))).thenAnswer(i -> i.getArgument(0));
        var r = req("probation").endDate(LocalDate.of(2026, 1, 1).plusDays(60))
                .officialSalaryRef(new BigDecimal("11764705.88")).build();

        ContractDto dto = service.createContract(r);

        assertEquals("PROBATION", dto.getContractType());
        assertEquals("HD-1", dto.getContractCode());
        assertEquals("ACTIVE", dto.getStatus());
        assertEquals(LocalDate.of(2026, 1, 1), dto.getSalaryEffectiveDate());
    }

    @Test
    void thirdFixedTermContractRejectedButPermanentAllowed() {
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        when(contractRepository.findByUserId(user.getId())).thenReturn(List.of(
                contract("FIXED_TERM", "EXPIRED", null), contract("fixed_term", "ACTIVE", null)));
        assertThrows(IllegalArgumentException.class,
                () -> service.createContract(req("FIXED_TERM").endDate(LocalDate.of(2027, 1, 1)).build()));

        when(contractRepository.save(any(Contract.class))).thenAnswer(i -> i.getArgument(0));
        assertEquals("PERMANENT", service.createContract(req("PERMANENT").build()).getContractType());
    }

    @Test
    void getContractsFiltersByStatusAndExpiringSoon() {
        LocalDate today = LocalDate.now();
        Contract soon = contract("FIXED_TERM", "ACTIVE", today.plusDays(10));
        Contract far = contract("FIXED_TERM", "ACTIVE", today.plusDays(90));
        Contract past = contract("FIXED_TERM", "ACTIVE", today.minusDays(1));
        Contract open = contract("PERMANENT", "ACTIVE", null);
        when(contractRepository.findByStatus("ACTIVE")).thenReturn(List.of(soon, far, past, open));

        List<ContractDto> expiring = service.getContracts("expiring_soon");
        assertEquals(1, expiring.size());
        assertEquals(soon.getId(), expiring.get(0).getId());

        assertEquals(4, service.getContracts("active").size());

        when(contractRepository.findAll()).thenReturn(List.of(open));
        assertEquals(1, service.getContracts(null).size());
        assertEquals(1, service.getContracts("  ").size());

        when(contractRepository.findByUserId(user.getId())).thenReturn(List.of(open, soon));
        assertEquals(2, service.getContractsByUserId(user.getId()).size());
    }
}
