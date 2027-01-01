package com.hdung7903.erp.modules.payroll.controller;

import com.hdung7903.erp.modules.payroll.dto.*;
import com.hdung7903.erp.modules.payroll.service.PayrollExcelService;
import com.hdung7903.erp.modules.payroll.service.PayrollService;
import com.hdung7903.erp.modules.payroll.service.PayrollSettingsService;
import com.hdung7903.erp.modules.payroll.service.PayslipPdfService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Payroll API. Everything is PAYROLL_VIEW (read) or PAYROLL_MANAGE (write) except the self-service
 * endpoints under {@code /me} and {@code /payslips/{id}}, where {@link PayrollService} checks ownership
 * and the released-period rule. Salary responses are marked {@code no-store}.
 */
@RestController
@RequestMapping("/api/v1/payroll")
@RequiredArgsConstructor
public class PayrollController {

    static final String VIEW = "PAYROLL_VIEW";
    private static final String XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    private final PayrollService payrollService;
    private final PayrollSettingsService settingsService;
    private final PayslipPdfService pdfService;
    private final PayrollExcelService excelService;

    // ── settings ──

    @GetMapping("/settings")
    @PreAuthorize("hasAuthority('PAYROLL_VIEW')")
    public PayrollSettingsDto settings() {
        return settingsService.get();
    }

    @PutMapping("/settings")
    @PreAuthorize("hasAuthority('PAYROLL_MANAGE')")
    public PayrollSettingsDto updateSettings(@Valid @RequestBody UpdatePayrollSettingsRequest request,
                                             @AuthenticationPrincipal CustomUserDetails principal) {
        return settingsService.update(request, principal.getUser());
    }

    // ── employees (dependents) ──

    @GetMapping("/employees")
    @PreAuthorize("hasAuthority('PAYROLL_VIEW')")
    public List<PayrollEmployeeDto> employees() {
        return payrollService.employees();
    }

    @PutMapping("/employees/{userId}/dependents")
    @PreAuthorize("hasAuthority('PAYROLL_MANAGE')")
    public PayrollEmployeeDto updateDependents(@PathVariable UUID userId, @Valid @RequestBody UpdateDependentsRequest request,
                                               @AuthenticationPrincipal CustomUserDetails principal) {
        return payrollService.updateDependents(userId, request.getDependents(), principal.getUser());
    }

    // ── periods ──

    @GetMapping("/periods")
    @PreAuthorize("hasAuthority('PAYROLL_VIEW')")
    public ResponseEntity<List<PayrollPeriodDto>> periods() {
        return noStore(payrollService.listPeriods());
    }

    @PostMapping("/periods")
    @PreAuthorize("hasAuthority('PAYROLL_MANAGE')")
    public ResponseEntity<PayrollPeriodDto> createPeriod(@Valid @RequestBody CreatePayrollPeriodRequest request,
                                                         @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.status(HttpStatus.CREATED).body(payrollService.createPeriod(request, principal.getUser()));
    }

    @GetMapping("/periods/{id}")
    @PreAuthorize("hasAuthority('PAYROLL_VIEW')")
    public ResponseEntity<PayrollPeriodDto> period(@PathVariable UUID id) {
        return noStore(payrollService.getPeriod(id));
    }

    @DeleteMapping("/periods/{id}")
    @PreAuthorize("hasAuthority('PAYROLL_MANAGE')")
    public ResponseEntity<Void> deletePeriod(@PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails principal) {
        payrollService.deletePeriod(id, principal.getUser());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/periods/{id}/calculate")
    @PreAuthorize("hasAuthority('PAYROLL_MANAGE')")
    public PayrollPeriodDto calculate(@PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails principal) {
        return payrollService.calculate(id, principal.getUser());
    }

    @PostMapping("/periods/{id}/reopen")
    @PreAuthorize("hasAuthority('PAYROLL_MANAGE')")
    public PayrollPeriodDto reopen(@PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails principal) {
        return payrollService.reopen(id, principal.getUser());
    }

    @PostMapping("/periods/{id}/approve")
    @PreAuthorize("hasAuthority('PAYROLL_MANAGE')")
    public PayrollPeriodDto approve(@PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails principal) {
        return payrollService.approve(id, principal.getUser(), true);
    }

    @PostMapping("/periods/{id}/pay")
    @PreAuthorize("hasAuthority('PAYROLL_MANAGE')")
    public PayrollPeriodDto markPaid(@PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails principal) {
        return payrollService.markPaid(id, principal.getUser(), true);
    }

    @GetMapping("/periods/{id}/payslips")
    @PreAuthorize("hasAuthority('PAYROLL_VIEW')")
    public ResponseEntity<List<PayslipDto>> payslips(@PathVariable UUID id) {
        return noStore(payrollService.payslipsOfPeriod(id));
    }

    @GetMapping(value = "/periods/{id}/export.xlsx", produces = XLSX)
    @PreAuthorize("hasAuthority('PAYROLL_VIEW')")
    public ResponseEntity<byte[]> export(@PathVariable UUID id) {
        PayrollPeriodDto period = payrollService.getPeriod(id);
        byte[] file = excelService.export(period, payrollService.payslipsOfPeriod(id));
        return file(file, PayrollExcelService.fileName(period), MediaType.parseMediaType(XLSX));
    }

    // ── adjustments ──

    @GetMapping("/periods/{id}/adjustments")
    @PreAuthorize("hasAuthority('PAYROLL_VIEW')")
    public ResponseEntity<List<PayrollAdjustmentDto>> adjustments(@PathVariable UUID id) {
        return noStore(payrollService.adjustments(id));
    }

    @PostMapping("/periods/{id}/adjustments")
    @PreAuthorize("hasAuthority('PAYROLL_MANAGE')")
    public ResponseEntity<PayrollAdjustmentDto> addAdjustment(@PathVariable UUID id,
                                                              @Valid @RequestBody CreatePayrollAdjustmentRequest request,
                                                              @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.status(HttpStatus.CREATED).body(payrollService.addAdjustment(id, request, principal.getUser()));
    }

    @DeleteMapping("/adjustments/{adjustmentId}")
    @PreAuthorize("hasAuthority('PAYROLL_MANAGE')")
    public ResponseEntity<Void> deleteAdjustment(@PathVariable UUID adjustmentId,
                                                 @AuthenticationPrincipal CustomUserDetails principal) {
        payrollService.deleteAdjustment(adjustmentId, principal.getUser());
        return ResponseEntity.noContent().build();
    }

    // ── self-service (ownership enforced in the service) ──

    @GetMapping("/me/payslips")
    public ResponseEntity<List<PayslipDto>> myPayslips(@AuthenticationPrincipal CustomUserDetails principal) {
        return noStore(payrollService.myPayslips(principal.getUser()));
    }

    @GetMapping("/payslips/{id}")
    public ResponseEntity<PayslipDto> payslip(@PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails principal) {
        return noStore(payrollService.payslipForViewer(id, principal.getUser(), canViewAll(principal)));
    }

    @GetMapping(value = "/payslips/{id}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> payslipPdf(@PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails principal) {
        PayslipDto dto = payrollService.payslipForViewer(id, principal.getUser(), canViewAll(principal));
        return file(pdfService.render(dto), PayslipPdfService.fileName(dto), MediaType.APPLICATION_PDF);
    }

    static boolean canViewAll(CustomUserDetails principal) {
        return principal.getAuthorities().stream().anyMatch(a -> VIEW.equals(a.getAuthority()));
    }

    private static <T> ResponseEntity<T> noStore(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }

    private static ResponseEntity<byte[]> file(byte[] body, String name, MediaType type) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name).build().toString())
                .contentType(type).body(body);
    }
}
