package com.hdung7903.erp.modules.billing.service;

import com.hdung7903.erp.modules.billing.entity.Client;
import com.hdung7903.erp.modules.billing.entity.ClientContract;
import com.hdung7903.erp.modules.billing.entity.ContractMilestone;
import com.hdung7903.erp.modules.billing.repository.ContractMilestoneRepository;
import com.hdung7903.erp.modules.notification.repository.NotificationRepository;
import com.hdung7903.erp.modules.notification.service.NotificationService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MilestoneDueServiceTest {

    @Mock ContractMilestoneRepository milestoneRepository;
    @Mock UserRepository userRepository;
    @Mock NotificationRepository notificationRepository;
    @Mock NotificationService notificationService;
    @InjectMocks MilestoneDueService service;

    private ContractMilestone milestone(LocalDate due) {
        Client client = Client.builder().name("Acme").build();
        ClientContract contract = ClientContract.builder().client(client).build();
        return ContractMilestone.builder().id(UUID.randomUUID()).contract(contract).name("Đợt 2")
                .amount(new BigDecimal("50000000")).dueDate(due).status("PLANNED").build();
    }

    @Test
    void notifiesAdminsAndPmsOnceAndMarksOverdue() {
        User admin = User.builder().id(UUID.randomUUID()).build();
        User pm = User.builder().id(UUID.randomUUID()).build();
        ContractMilestone overdue = milestone(LocalDate.now().minusDays(3));
        when(milestoneRepository.findDueBy(any(), any())).thenReturn(List.of(overdue));
        when(userRepository.findByRole_NameIn(any())).thenReturn(List.of(admin, pm));
        // admin was already told earlier
        when(notificationRepository.existsByUserIdAndReferenceIdAndNotificationType(admin.getId(), overdue.getId(), "MILESTONE_DUE")).thenReturn(true);
        when(notificationRepository.existsByUserIdAndReferenceIdAndNotificationType(pm.getId(), overdue.getId(), "MILESTONE_DUE")).thenReturn(false);

        int created = service.runCheck();

        assertEquals(1, created);
        verify(notificationService).createNotification(eq(pm), eq("Mốc thanh toán quá hạn"), anyString(), eq("MILESTONE_DUE"), eq(overdue.getId()));
        verify(notificationService, never()).createNotification(eq(admin), anyString(), anyString(), anyString(), any());
    }

    @Test
    void doesNothingWhenNothingIsDue() {
        when(milestoneRepository.findDueBy(any(), any())).thenReturn(List.of());
        assertEquals(0, service.runCheck());
        verify(notificationService, never()).createNotification(any(), anyString(), anyString(), anyString(), any());
    }
}
