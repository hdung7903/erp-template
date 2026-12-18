package com.hdung7903.erp.modules.hrm.service;

import com.hdung7903.erp.modules.hrm.entity.Contract;
import com.hdung7903.erp.modules.hrm.repository.ContractRepository;
import com.hdung7903.erp.modules.notification.repository.NotificationRepository;
import com.hdung7903.erp.modules.notification.service.NotificationService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Sends warnings to HR / Admin when labor contracts are about to expire (within 30 days).
 * Runs daily and is idempotent per contract (won't notify the same HR user twice for the
 * same contract). Also exposed as a manually-triggerable method for admins.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ContractExpiryService {

    private static final int WARNING_WINDOW_DAYS = 30;
    private static final String NOTIF_TYPE = "CONTRACT_EXPIRY";

    private final ContractRepository contractRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;

    /** Runs every day at 08:00 server time. */
    @Scheduled(cron = "0 0 8 * * *")
    public void scheduledExpiryCheck() {
        int count = runExpiryCheck();
        log.info("Contract expiry scheduled check completed. Notifications created: {}", count);
    }

    /**
     * Core logic: finds ACTIVE contracts expiring within the warning window and notifies
     * HR managers + admins. Returns the number of notifications created.
     */
    @Transactional
    public int runExpiryCheck() {
        LocalDate today = LocalDate.now();
        LocalDate limit = today.plusDays(WARNING_WINDOW_DAYS);

        List<Contract> expiring = contractRepository.findByStatusAndEndDateBetween("ACTIVE", today, limit);
        if (expiring.isEmpty()) {
            return 0;
        }

        List<User> recipients = userRepository.findByRole_NameIn(List.of("HR_MANAGER", "ADMIN"));
        if (recipients.isEmpty()) {
            return 0;
        }

        int created = 0;
        for (Contract contract : expiring) {
            long daysLeft = ChronoUnit.DAYS.between(today, contract.getEndDate());
            String employeeName = contract.getUser() != null ? contract.getUser().getFullName() : "(không rõ)";
            String content = String.format(
                    "Hợp đồng %s của nhân viên %s sẽ hết hạn vào %s (còn %d ngày). Vui lòng chuẩn bị gia hạn/tái ký.",
                    contract.getContractCode(), employeeName, contract.getEndDate(), daysLeft);

            for (User recipient : recipients) {
                // Idempotency: skip if this recipient was already notified about this contract
                boolean already = notificationRepository
                        .existsByUserIdAndReferenceIdAndNotificationType(recipient.getId(), contract.getId(), NOTIF_TYPE);
                if (already) continue;

                notificationService.createNotification(
                        recipient,
                        "Hợp đồng sắp hết hạn",
                        content,
                        NOTIF_TYPE,
                        contract.getId());
                created++;
            }
        }
        return created;
    }
}
