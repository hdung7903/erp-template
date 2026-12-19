package com.hdung7903.erp.modules.billing.service;

import com.hdung7903.erp.modules.billing.entity.ContractMilestone;
import com.hdung7903.erp.modules.billing.repository.ContractMilestoneRepository;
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
 * Warns Admin and Project Managers about payment milestones that are due within a week or already
 * overdue and not yet paid. Idempotent per recipient and milestone, so a daily run never repeats itself.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class MilestoneDueService {

    static final int WARNING_WINDOW_DAYS = 7;
    static final String NOTIF_TYPE = "MILESTONE_DUE";

    private final ContractMilestoneRepository milestoneRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;

    @Scheduled(cron = "0 15 8 * * *")
    public void scheduledCheck() {
        log.info("Milestone due check done. Notifications created: {}", runCheck());
    }

    /** Returns the number of notifications created. */
    @Transactional
    public int runCheck() {
        LocalDate today = LocalDate.now();
        List<ContractMilestone> due = milestoneRepository.findDueBy(List.of("PLANNED", "INVOICED"),
                today.plusDays(WARNING_WINDOW_DAYS));
        if (due.isEmpty()) return 0;

        List<User> recipients = userRepository.findByRole_NameIn(List.of("ADMIN", "PROJECT_MANAGER"));
        int created = 0;
        for (ContractMilestone m : due) {
            long days = ChronoUnit.DAYS.between(today, m.getDueDate());
            String when = days < 0 ? "đã quá hạn " + (-days) + " ngày" : days == 0 ? "đến hạn hôm nay" : "đến hạn sau " + days + " ngày";
            String content = String.format("Mốc thanh toán \"%s\" của khách hàng %s (%s đ) %s (hạn %s).",
                    m.getName(), m.getContract().getClient().getName(), m.getAmount().stripTrailingZeros().toPlainString(),
                    when, m.getDueDate());
            for (User r : recipients) {
                if (notificationRepository.existsByUserIdAndReferenceIdAndNotificationType(r.getId(), m.getId(), NOTIF_TYPE)) continue;
                notificationService.createNotification(r, days < 0 ? "Mốc thanh toán quá hạn" : "Mốc thanh toán sắp đến hạn",
                        content, NOTIF_TYPE, m.getId());
                created++;
            }
        }
        return created;
    }
}
