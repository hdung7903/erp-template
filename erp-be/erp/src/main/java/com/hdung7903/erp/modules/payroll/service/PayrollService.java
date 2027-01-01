package com.hdung7903.erp.modules.payroll.service;

import com.hdung7903.erp.modules.hrm.entity.Contract;
import com.hdung7903.erp.modules.hrm.entity.ContractAmendment;
import com.hdung7903.erp.modules.hrm.entity.LeaveRequest;
import com.hdung7903.erp.modules.hrm.entity.Timekeeping;
import com.hdung7903.erp.modules.hrm.repository.ContractAmendmentRepository;
import com.hdung7903.erp.modules.hrm.repository.ContractRepository;
import com.hdung7903.erp.modules.hrm.repository.LeaveRequestRepository;
import com.hdung7903.erp.modules.hrm.repository.TimekeepingRepository;
import com.hdung7903.erp.modules.notification.service.NotificationService;
import com.hdung7903.erp.modules.payroll.dto.*;
import com.hdung7903.erp.modules.payroll.entity.PayrollAdjustment;
import com.hdung7903.erp.modules.payroll.entity.PayrollEmployeeProfile;
import com.hdung7903.erp.modules.payroll.entity.PayrollPeriod;
import com.hdung7903.erp.modules.payroll.entity.Payslip;
import com.hdung7903.erp.modules.payroll.repository.PayrollAdjustmentRepository;
import com.hdung7903.erp.modules.payroll.repository.PayrollEmployeeProfileRepository;
import com.hdung7903.erp.modules.payroll.repository.PayrollPeriodRepository;
import com.hdung7903.erp.modules.payroll.repository.PayslipRepository;
import com.hdung7903.erp.modules.setting.service.SystemConfigService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import com.hdung7903.erp.shared.audit.AuditLogService;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Payroll periods, payslips and adjustments.
 *
 * <p>Security: controller methods are guarded by PAYROLL_VIEW / PAYROLL_MANAGE. The only paths open to
 * every authenticated user are {@link #myPayslips} and {@link #payslipForViewer}, which enforce
 * ownership and the released-period rule here, so a guessed payslip id never leaks another
 * employee's salary (both "not yours" and "not released" answer 404).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PayrollService {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final PayrollPeriodRepository periodRepository;
    private final PayslipRepository payslipRepository;
    private final PayrollAdjustmentRepository adjustmentRepository;
    private final PayrollEmployeeProfileRepository profileRepository;
    private final PayrollSettingsService settingsService;
    private final PayrollCalculator calculator;
    private final ContractRepository contractRepository;
    private final ContractAmendmentRepository amendmentRepository;
    private final TimekeepingRepository timekeepingRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final NotificationService notificationService;
    private final SystemConfigService systemConfigService;
    private final EntityManager entityManager;

    // ───────────────────────────── periods ─────────────────────────────

    @Transactional(readOnly = true)
    public List<PayrollPeriodDto> listPeriods() {
        return periodRepository.findAllByOrderByYearDescMonthDesc().stream()
                .map(p -> toDto(p, payslipRepository.findByPeriod(p.getId()))).toList();
    }

    @Transactional(readOnly = true)
    public PayrollPeriodDto getPeriod(UUID id) {
        PayrollPeriod p = period(id);
        return toDto(p, payslipRepository.findByPeriod(id));
    }

    @Transactional
    public PayrollPeriodDto createPeriod(CreatePayrollPeriodRequest r, User actor) {
        if (periodRepository.findByYearAndMonth(r.getYear(), r.getMonth()).isPresent()) {
            throw new IllegalArgumentException("Kỳ lương " + r.getMonth() + "/" + r.getYear() + " đã tồn tại.");
        }
        PayrollPeriod p;
        try {
            p = periodRepository.saveAndFlush(PayrollPeriod.builder()
                    .year(r.getYear()).month(r.getMonth()).status(PayrollPeriod.DRAFT)
                    .createdBy(email(actor)).build());
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            // Another request created the same month between the check and the insert.
            throw new IllegalArgumentException("Kỳ lương " + r.getMonth() + "/" + r.getYear() + " đã tồn tại.");
        }
        audit(actor, "CREATE_PAYROLL", p, "Tạo kỳ lương " + label(p) + ".");
        return toDto(p, List.of());
    }

    @Transactional
    public void deletePeriod(UUID id, User actor) {
        PayrollPeriod p = lock(id);
        if (!PayrollPeriod.DRAFT.equals(p.getStatus())) {
            throw new IllegalStateException("Chỉ xoá được kỳ lương ở trạng thái Nháp.");
        }
        audit(actor, "DELETE_PAYROLL", p, "Xoá kỳ lương " + label(p) + ".");
        periodRepository.delete(p);
    }

    /** DRAFT or CALCULATED -> CALCULATED. Replaces every payslip of the period. */
    @Transactional
    public PayrollPeriodDto calculate(UUID id, User actor) {
        PayrollPeriod p = lock(id);
        if (!PayrollPeriod.DRAFT.equals(p.getStatus()) && !PayrollPeriod.CALCULATED.equals(p.getStatus())) {
            throw new IllegalStateException("Kỳ lương " + label(p) + " đã duyệt, không thể tính lại.");
        }
        List<Payslip> slips = recalculate(p);
        p.setStatus(PayrollPeriod.CALCULATED);
        p.setCalculatedAt(LocalDateTime.now());
        p.setCalculatedBy(email(actor));
        p.setSettingsSnapshot(JSON.writeValueAsString(settingsService.get()));
        periodRepository.save(p);
        audit(actor, "CALCULATE_PAYROLL", p, "Tính lương kỳ " + label(p) + ": " + slips.size() + " phiếu lương.");
        return toDto(p, slips);
    }

    /** CALCULATED -> DRAFT. Payslips are discarded; adjustments are kept. */
    @Transactional
    public PayrollPeriodDto reopen(UUID id, User actor) {
        PayrollPeriod p = lock(id);
        requireStatus(p, PayrollPeriod.CALCULATED, "mở lại");
        payslipRepository.deleteByPeriod(p.getId());
        p.setStatus(PayrollPeriod.DRAFT);
        p.setCalculatedAt(null);
        p.setCalculatedBy(null);
        p.setSettingsSnapshot(null);
        periodRepository.save(p);
        audit(actor, "REOPEN_PAYROLL", p, "Mở lại kỳ lương " + label(p) + " về Nháp.");
        return toDto(p, List.of());
    }

    /** CALCULATED -> APPROVED. From here the period is immutable and employees can see their payslips. */
    @Transactional
    public PayrollPeriodDto approve(UUID id, User actor, boolean notify) {
        PayrollPeriod p = lock(id);
        requireStatus(p, PayrollPeriod.CALCULATED, "duyệt");
        requireDifferentApprover(p, actor);
        List<Payslip> slips = payslipRepository.findByPeriod(p.getId());
        if (slips.isEmpty()) {
            throw new IllegalStateException("Kỳ lương " + label(p) + " chưa có phiếu lương nào để duyệt.");
        }
        p.setStatus(PayrollPeriod.APPROVED);
        p.setApprovedAt(LocalDateTime.now());
        p.setApprovedBy(email(actor));
        periodRepository.save(p);
        audit(actor, "APPROVE_PAYROLL", p, "Duyệt kỳ lương " + label(p) + " (" + slips.size() + " phiếu lương).");
        if (notify) notifyEmployees(slips, "Phiếu lương tháng " + label(p),
                "Phiếu lương tháng " + label(p) + " đã sẵn sàng. Xem tại Phiếu lương của tôi.");
        return toDto(p, slips);
    }

    /** APPROVED -> PAID. */
    @Transactional
    public PayrollPeriodDto markPaid(UUID id, User actor, boolean notify) {
        PayrollPeriod p = lock(id);
        requireStatus(p, PayrollPeriod.APPROVED, "đánh dấu đã trả");
        List<Payslip> slips = payslipRepository.findByPeriod(p.getId());
        p.setStatus(PayrollPeriod.PAID);
        p.setPaidAt(LocalDateTime.now());
        p.setPaidBy(email(actor));
        periodRepository.save(p);
        audit(actor, "PAY_PAYROLL", p, "Đánh dấu đã trả lương kỳ " + label(p) + ".");
        if (notify) notifyEmployees(slips, "Đã trả lương tháng " + label(p),
                "Lương tháng " + label(p) + " đã được thanh toán.");
        return toDto(p, slips);
    }

    // ───────────────────────────── payslips ─────────────────────────────

    @Transactional(readOnly = true)
    public List<PayslipDto> payslipsOfPeriod(UUID periodId) {
        period(periodId);
        Map<UUID, List<PayrollAdjustment>> adj = adjustmentRepository.findByPeriod(periodId).stream()
                .collect(Collectors.groupingBy(a -> a.getUser().getId()));
        return payslipRepository.findByPeriod(periodId).stream()
                .map(s -> toDto(s, adj.getOrDefault(s.getUser().getId(), List.of()))).toList();
    }

    /** Own payslips of released (APPROVED/PAID) periods only. */
    @Transactional(readOnly = true)
    public List<PayslipDto> myPayslips(User viewer) {
        return payslipRepository.findByUserAndStatuses(viewer.getId(), PayrollPeriod.RELEASED).stream()
                .map(s -> forEmployee(toDto(s, adjustmentRepository.findByPeriodAndUser(s.getPeriod().getId(), viewer.getId()))))
                .toList();
    }

    /**
     * Payslip by id. {@code canViewAll} (PAYROLL_VIEW) sees any payslip; anyone else only their own and
     * only once the period is released. Every refusal is a 404 so ids cannot be probed.
     */
    @Transactional(readOnly = true)
    public PayslipDto payslipForViewer(UUID id, User viewer, boolean canViewAll) {
        Payslip s = payslipEntityForViewer(id, viewer, canViewAll);
        PayslipDto dto = toDto(s, adjustmentRepository.findByPeriodAndUser(s.getPeriod().getId(), s.getUser().getId()));
        return canViewAll ? dto : forEmployee(dto);
    }

    /** The employee's own view drops HR-internal data: who entered each adjustment and calculation warnings. */
    static PayslipDto forEmployee(PayslipDto dto) {
        if (dto.getAdjustments() != null) {
            dto.getAdjustments().forEach(a -> a.setCreatedBy(null));
        }
        dto.setWarnings(List.of());
        return dto;
    }

    @Transactional(readOnly = true)
    public Payslip payslipEntityForViewer(UUID id, User viewer, boolean canViewAll) {
        Payslip s = payslipRepository.findWithPeriod(id)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy phiếu lương."));
        if (!canViewAll) {
            boolean own = viewer != null && s.getUser().getId().equals(viewer.getId());
            if (!own || !PayrollPeriod.RELEASED.contains(s.getPeriod().getStatus())) {
                throw new NoSuchElementException("Không tìm thấy phiếu lương.");
            }
        }
        return s;
    }

    // ─────────────────────────── adjustments ───────────────────────────

    @Transactional(readOnly = true)
    public List<PayrollAdjustmentDto> adjustments(UUID periodId) {
        period(periodId);
        return adjustmentRepository.findByPeriod(periodId).stream().map(PayrollService::toDto).toList();
    }

    /** Allowed while DRAFT or CALCULATED; a CALCULATED period is recalculated so the review stays correct. */
    @Transactional
    public PayrollAdjustmentDto addAdjustment(UUID periodId, CreatePayrollAdjustmentRequest r, User actor) {
        PayrollPeriod p = lock(periodId);
        requireEditable(p);
        requireNotSelf(actor, r.getUserId(), "thêm");
        User employee = userRepository.findById(r.getUserId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhân viên."));
        YearMonth ym = YearMonth.of(p.getYear(), p.getMonth());
        boolean hasContract = contractRepository.findOverlapping(ym.atDay(1), ym.atEndOfMonth()).stream()
                .anyMatch(c -> c.getUser().getId().equals(employee.getId()));
        if (!hasContract) {
            throw new IllegalArgumentException("Nhân viên không có hợp đồng trong kỳ lương " + label(p) + ".");
        }
        PayrollAdjustment a = adjustmentRepository.save(PayrollAdjustment.builder()
                .period(p).user(employee).type(r.getType())
                .amount(r.getAmount().setScale(0, java.math.RoundingMode.HALF_UP))
                .reason(r.getReason().trim()).createdBy(email(actor)).build());
        audit(actor, "ADJUST_PAYROLL", p, "Thêm điều chỉnh " + r.getType() + " cho " + employee.getEmail()
                + " trong kỳ " + label(p) + ".");
        recalcIfCalculated(p);
        return toDto(a);
    }

    @Transactional
    public void deleteAdjustment(UUID adjustmentId, User actor) {
        PayrollAdjustment a = adjustmentRepository.findWithPeriod(adjustmentId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy điều chỉnh."));
        PayrollPeriod p = lock(a.getPeriod().getId());
        requireEditable(p);
        requireNotSelf(actor, a.getUser().getId(), "xoá");
        adjustmentRepository.delete(a);
        adjustmentRepository.flush();
        audit(actor, "ADJUST_PAYROLL", p, "Xoá điều chỉnh " + a.getType() + " của " + a.getUser().getEmail()
                + " trong kỳ " + label(p) + ".");
        recalcIfCalculated(p);
    }

    // ──────────────────────────── employees ────────────────────────────

    @Transactional(readOnly = true)
    public List<PayrollEmployeeDto> employees() {
        Map<UUID, Integer> deps = profileRepository.findAll().stream()
                .collect(Collectors.toMap(PayrollEmployeeProfile::getUserId, PayrollEmployeeProfile::getDependents));
        return userRepository.findAll().stream()
                .filter(u -> "ACTIVE".equals(u.getStatus()))
                .sorted(Comparator.comparing(User::getFullName, Comparator.nullsLast(String::compareTo)))
                .map(u -> PayrollEmployeeDto.builder().userId(u.getId()).fullName(u.getFullName()).email(u.getEmail())
                        .departmentName(u.getDepartment() != null ? u.getDepartment().getName() : null)
                        .dependents(deps.getOrDefault(u.getId(), 0)).build())
                .toList();
    }

    @Transactional
    public PayrollEmployeeDto updateDependents(UUID userId, int dependents, User actor) {
        User u = userRepository.findById(userId).orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhân viên."));
        PayrollEmployeeProfile profile = profileRepository.findById(userId)
                .orElseGet(() -> PayrollEmployeeProfile.builder().userId(userId).build());
        profile.setDependents(dependents);
        profile.setUpdatedAt(LocalDateTime.now());
        profileRepository.save(profile);
        auditLogService.saveLog(actor != null ? actor.getId() : null, email(actor), "UPDATE_DEPENDENTS",
                "PayrollEmployeeProfile", userId, "Cập nhật số người phụ thuộc của " + u.getEmail() + ".");
        return PayrollEmployeeDto.builder().userId(u.getId()).fullName(u.getFullName()).email(u.getEmail())
                .departmentName(u.getDepartment() != null ? u.getDepartment().getName() : null)
                .dependents(dependents).build();
    }

    // ─────────────────────────── calculation ───────────────────────────

    private void recalcIfCalculated(PayrollPeriod p) {
        if (PayrollPeriod.CALCULATED.equals(p.getStatus())) {
            recalculate(p);
            p.setCalculatedAt(LocalDateTime.now());
            p.setSettingsSnapshot(JSON.writeValueAsString(settingsService.get()));
            periodRepository.save(p);
        }
    }

    private List<Payslip> recalculate(PayrollPeriod p) {
        YearMonth ym = YearMonth.of(p.getYear(), p.getMonth());
        LocalDate first = ym.atDay(1), last = ym.atEndOfMonth();
        PayrollCalculator.Rules rules = settingsService.rules();

        List<Contract> contracts = contractRepository.findOverlapping(first, last);
        Map<UUID, List<Contract>> byUser = contracts.stream()
                .collect(Collectors.groupingBy(c -> c.getUser().getId(), LinkedHashMap::new, Collectors.toList()));
        Map<UUID, List<ContractAmendment>> amendments = contracts.isEmpty() ? Map.of()
                : amendmentRepository.findByContractIds(contracts.stream().map(Contract::getId).toList()).stream()
                .collect(Collectors.groupingBy(a -> a.getContract().getId()));
        Map<UUID, Set<LocalDate>> attended = new HashMap<>();
        for (Timekeeping t : timekeepingRepository.findByWorkDateBetween(first, last)) {
            if (t.getCheckIn() == null || "ABSENT".equalsIgnoreCase(t.getStatus())) continue;
            attended.computeIfAbsent(t.getUser().getId(), k -> new HashSet<>()).add(t.getWorkDate());
        }
        SystemConfigService.WorkingHoursConfig wh = systemConfigService.getWorkingHours();
        PayrollCalculator.WorkHours hours = new PayrollCalculator.WorkHours(
                wh.getStartHour(), wh.getEndHour(), wh.getLunchStart(), wh.getLunchEnd());
        Map<UUID, List<PayrollCalculator.LeaveSpan>> leaves = new HashMap<>();
        for (LeaveRequest l : leaveRequestRepository.findApprovedOverlapping(first.atStartOfDay(), last.atTime(LocalTime.MAX))) {
            leaves.computeIfAbsent(l.getUser().getId(), k -> new ArrayList<>())
                    .add(PayrollCalculator.LeaveSpan.of(l.getLeaveType(), l.getStartDate(), l.getEndDate(), l.getTotalDays(), hours));
        }
        Map<UUID, List<PayrollCalculator.Adjustment>> adjustments = new HashMap<>();
        for (PayrollAdjustment a : adjustmentRepository.findByPeriod(p.getId())) {
            adjustments.computeIfAbsent(a.getUser().getId(), k -> new ArrayList<>())
                    .add(new PayrollCalculator.Adjustment(a.getType(), a.getAmount()));
        }
        Map<UUID, Integer> dependents = profileRepository.findAllById(byUser.keySet()).stream()
                .collect(Collectors.toMap(PayrollEmployeeProfile::getUserId, PayrollEmployeeProfile::getDependents));

        payslipRepository.deleteByPeriod(p.getId());
        List<Payslip> out = new ArrayList<>();
        for (Map.Entry<UUID, List<Contract>> e : byUser.entrySet()) {
            UUID userId = e.getKey();
            User user = e.getValue().get(0).getUser();
            List<PayrollCalculator.ContractTerm> terms = e.getValue().stream().map(c -> new PayrollCalculator.ContractTerm(
                    c.getContractCode(), c.getStartDate(), c.getEndDate(), c.getSalaryEffectiveDate(), c.getBasicSalary(),
                    c.getAllowances(),
                    amendments.getOrDefault(c.getId(), List.of()).stream()
                            .map(a -> new PayrollCalculator.SalaryChange(a.getEffectiveDate(), a.getNewBasicSalary(), a.getNewAllowances()))
                            .toList(), c.getContractType())).toList();
            PayrollCalculator.Result r = calculator.calculate(rules, new PayrollCalculator.EmployeeInput(ym, terms,
                    attended.getOrDefault(userId, Set.of()), leaves.getOrDefault(userId, List.of()),
                    adjustments.getOrDefault(userId, List.of()), dependents.getOrDefault(userId, 0)));
            if (r == null) continue;
            out.add(toEntity(p, user, r));
        }
        return payslipRepository.saveAll(out);
    }

    private static Payslip toEntity(PayrollPeriod p, User u, PayrollCalculator.Result r) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("allowances", r.allowances());
        details.put("segments", r.segments());
        details.put("taxSlices", r.taxSlices());
        details.put("warnings", r.warnings());
        return Payslip.builder().period(p).user(u)
                .employeeName(u.getFullName()).employeeEmail(u.getEmail())
                .departmentName(u.getDepartment() != null ? u.getDepartment().getName() : null)
                .contractCode(r.contractCode()).baseSalary(r.baseSalary())
                .standardDays(r.standardDays()).workedDays(r.workedDays()).paidLeaveDays(r.paidLeaveDays())
                .unpaidLeaveDays(r.unpaidLeaveDays()).payableDays(r.payableDays())
                .proratedSalary(r.proratedSalary()).allowanceTotal(r.allowanceTotal()).bonusTotal(r.bonusTotal())
                .deductionTotal(r.deductionTotal()).grossIncome(r.grossIncome()).insuranceSalary(r.insuranceSalary())
                .socialInsurance(r.socialInsurance()).healthInsurance(r.healthInsurance())
                .unemploymentInsurance(r.unemploymentInsurance()).dependents(r.dependents())
                .familyDeduction(r.familyDeduction()).taxableIncome(r.taxableIncome())
                .assessableIncome(r.assessableIncome()).personalIncomeTax(r.personalIncomeTax()).netPay(r.netPay())
                .details(JSON.writeValueAsString(details)).build();
    }

    // ───────────────────────────── helpers ─────────────────────────────

    private PayrollPeriod period(UUID id) {
        return periodRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Không tìm thấy kỳ lương."));
    }

    /**
     * Row-locks the period and returns its current state. The refresh matters when the period is already
     * in the persistence context (deleteAdjustment reads it through the adjustment first): Hibernate then
     * takes the lock but hands back the stale managed instance, so a status committed by another
     * transaction in between (e.g. APPROVED) would be missed and later overwritten.
     */
    private PayrollPeriod lock(UUID id) {
        PayrollPeriod p = periodRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy kỳ lương."));
        entityManager.refresh(p);
        return p;
    }

    private static void requireStatus(PayrollPeriod p, String expected, String action) {
        if (!expected.equals(p.getStatus())) {
            throw new IllegalStateException("Không thể " + action + " kỳ lương " + label(p) + " ở trạng thái " + p.getStatus() + ".");
        }
    }

    private static void requireEditable(PayrollPeriod p) {
        if (p.isLocked()) {
            throw new IllegalStateException("Kỳ lương " + label(p) + " đã duyệt, không thể điều chỉnh.");
        }
    }

    static String label(PayrollPeriod p) {
        return String.format("%02d/%d", p.getMonth(), p.getYear());
    }

    /**
     * Maker-checker: whoever last calculated the period, or entered any of its adjustments, cannot approve it.
     * System runs (demo seeder, actor null) are exempt.
     */
    private void requireDifferentApprover(PayrollPeriod p, User actor) {
        if (actor == null) return;
        String me = actor.getEmail();
        boolean calculatedByMe = me.equalsIgnoreCase(p.getCalculatedBy());
        boolean adjustedByMe = adjustmentRepository.findByPeriod(p.getId()).stream()
                .anyMatch(a -> me.equalsIgnoreCase(a.getCreatedBy()));
        if (calculatedByMe || adjustedByMe) {
            throw new IllegalStateException("Người tính lương hoặc nhập điều chỉnh của kỳ " + label(p)
                    + " không được tự duyệt. Nhờ một người khác có quyền quản lý bảng lương duyệt.");
        }
    }

    /** Nobody adds or removes a bonus or deduction on their own payslip. */
    private static void requireNotSelf(User actor, UUID employeeId, String action) {
        if (actor != null && actor.getId() != null && actor.getId().equals(employeeId)) {
            throw new IllegalStateException("Bạn không được " + action + " điều chỉnh lương của chính mình.");
        }
    }

    private static String email(User actor) {
        return actor != null ? actor.getEmail() : "SYSTEM";
    }

    private void audit(User actor, String action, PayrollPeriod p, String details) {
        auditLogService.saveLog(actor != null ? actor.getId() : null, email(actor), action, "PayrollPeriod", p.getId(), details);
    }

    private void notifyEmployees(List<Payslip> slips, String title, String content) {
        for (Payslip s : slips) {
            try {
                notificationService.createNotification(s.getUser(), title, content, "PAYSLIP", s.getId());
            } catch (Exception e) {
                log.error("Failed to send payslip notification for payslip {}", s.getId(), e);
            }
        }
    }

    static PayrollTotalsDto totals(List<Payslip> slips) {
        BigDecimal gross = BigDecimal.ZERO, ins = BigDecimal.ZERO, pit = BigDecimal.ZERO, bonus = BigDecimal.ZERO,
                ded = BigDecimal.ZERO, net = BigDecimal.ZERO;
        for (Payslip s : slips) {
            gross = gross.add(s.getGrossIncome());
            ins = ins.add(s.insuranceTotal());
            pit = pit.add(s.getPersonalIncomeTax());
            bonus = bonus.add(s.getBonusTotal());
            ded = ded.add(s.getDeductionTotal());
            net = net.add(s.getNetPay());
        }
        return PayrollTotalsDto.builder().employees(slips.size()).grossIncome(gross).insurance(ins)
                .personalIncomeTax(pit).bonuses(bonus).deductions(ded).netPay(net).build();
    }

    private static PayrollPeriodDto toDto(PayrollPeriod p, List<Payslip> slips) {
        return PayrollPeriodDto.builder().id(p.getId()).year(p.getYear()).month(p.getMonth()).status(p.getStatus())
                .calculatedAt(p.getCalculatedAt()).calculatedBy(p.getCalculatedBy()).approvedAt(p.getApprovedAt()).approvedBy(p.getApprovedBy())
                .paidAt(p.getPaidAt()).paidBy(p.getPaidBy()).createdBy(p.getCreatedBy()).createdAt(p.getCreatedAt())
                .totals(totals(slips)).build();
    }

    static PayrollAdjustmentDto toDto(PayrollAdjustment a) {
        return PayrollAdjustmentDto.builder().id(a.getId()).periodId(a.getPeriod().getId()).userId(a.getUser().getId())
                .employeeName(a.getUser().getFullName()).type(a.getType()).amount(a.getAmount()).reason(a.getReason())
                .createdBy(a.getCreatedBy()).createdAt(a.getCreatedAt()).build();
    }

    static PayslipDto toDto(Payslip s, List<PayrollAdjustment> adjustments) {
        Details d = readDetails(s.getDetails());
        return PayslipDto.builder().id(s.getId()).periodId(s.getPeriod().getId()).year(s.getPeriod().getYear())
                .month(s.getPeriod().getMonth()).periodStatus(s.getPeriod().getStatus()).userId(s.getUser().getId())
                .employeeName(s.getEmployeeName()).employeeEmail(s.getEmployeeEmail()).departmentName(s.getDepartmentName())
                .contractCode(s.getContractCode()).baseSalary(s.getBaseSalary()).standardDays(s.getStandardDays())
                .workedDays(s.getWorkedDays()).paidLeaveDays(s.getPaidLeaveDays()).unpaidLeaveDays(s.getUnpaidLeaveDays())
                .payableDays(s.getPayableDays()).proratedSalary(s.getProratedSalary()).allowanceTotal(s.getAllowanceTotal())
                .bonusTotal(s.getBonusTotal()).deductionTotal(s.getDeductionTotal()).grossIncome(s.getGrossIncome())
                .insuranceSalary(s.getInsuranceSalary()).socialInsurance(s.getSocialInsurance())
                .healthInsurance(s.getHealthInsurance()).unemploymentInsurance(s.getUnemploymentInsurance())
                .insuranceTotal(s.insuranceTotal()).dependents(s.getDependents()).familyDeduction(s.getFamilyDeduction())
                .taxableIncome(s.getTaxableIncome()).assessableIncome(s.getAssessableIncome())
                .personalIncomeTax(s.getPersonalIncomeTax()).netPay(s.getNetPay())
                .allowances(d.allowances == null ? List.of() : d.allowances)
                .segments(d.segments == null ? List.of() : d.segments)
                .taxSlices(d.taxSlices == null ? List.of() : d.taxSlices)
                .warnings(d.warnings == null ? List.of() : d.warnings)
                .adjustments(adjustments.stream().map(PayrollService::toDto).toList())
                .build();
    }

    static Details readDetails(String json) {
        if (json == null || json.isBlank()) return new Details();
        try {
            return JSON.readValue(json, Details.class);
        } catch (RuntimeException e) {
            log.warn("Unreadable payslip details: {}", e.getMessage());
            return new Details();
        }
    }

    /** Shape of {@link Payslip#getDetails()}; unknown keys are ignored. */
    @lombok.Data
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties(ignoreUnknown = true)
    public static class Details {
        private List<PayslipDto.PayslipLineDto> allowances;
        private List<PayslipDto.PayslipSegmentDto> segments;
        private List<PayslipDto.PayslipTaxSliceDto> taxSlices;
        private List<String> warnings;
    }
}
