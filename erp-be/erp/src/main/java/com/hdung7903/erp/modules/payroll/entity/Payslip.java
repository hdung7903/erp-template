package com.hdung7903.erp.modules.payroll.entity;

import com.hdung7903.erp.modules.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Calculated pay of one employee for one period. Figures are a snapshot: later contract or settings
 * changes do not alter a payslip until the period is recalculated (only possible before approval).
 */
@Entity
@Table(name = "payslips")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payslip {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "period_id", nullable = false)
    private PayrollPeriod period;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "employee_name", nullable = false, length = 100)
    private String employeeName;

    @Column(name = "employee_email", nullable = false, length = 100)
    private String employeeEmail;

    @Column(name = "department_name", length = 100)
    private String departmentName;

    @Column(name = "contract_code", length = 50)
    private String contractCode;

    @Column(name = "base_salary", nullable = false, precision = 15)
    private BigDecimal baseSalary;

    @Column(name = "standard_days", nullable = false, precision = 5, scale = 2)
    private BigDecimal standardDays;

    @Column(name = "worked_days", nullable = false, precision = 5, scale = 2)
    private BigDecimal workedDays;

    @Column(name = "paid_leave_days", nullable = false, precision = 5, scale = 2)
    private BigDecimal paidLeaveDays;

    @Column(name = "unpaid_leave_days", nullable = false, precision = 5, scale = 2)
    private BigDecimal unpaidLeaveDays;

    @Column(name = "payable_days", nullable = false, precision = 5, scale = 2)
    private BigDecimal payableDays;

    @Column(name = "prorated_salary", nullable = false, precision = 15)
    private BigDecimal proratedSalary;

    @Column(name = "allowance_total", nullable = false, precision = 15)
    private BigDecimal allowanceTotal;

    @Column(name = "bonus_total", nullable = false, precision = 15)
    private BigDecimal bonusTotal;

    @Column(name = "deduction_total", nullable = false, precision = 15)
    private BigDecimal deductionTotal;

    @Column(name = "gross_income", nullable = false, precision = 15)
    private BigDecimal grossIncome;

    @Column(name = "insurance_salary", nullable = false, precision = 15)
    private BigDecimal insuranceSalary;

    @Column(name = "social_insurance", nullable = false, precision = 15)
    private BigDecimal socialInsurance;

    @Column(name = "health_insurance", nullable = false, precision = 15)
    private BigDecimal healthInsurance;

    @Column(name = "unemployment_insurance", nullable = false, precision = 15)
    private BigDecimal unemploymentInsurance;

    @Column(nullable = false)
    private Integer dependents;

    @Column(name = "family_deduction", nullable = false, precision = 15)
    private BigDecimal familyDeduction;

    @Column(name = "taxable_income", nullable = false, precision = 15)
    private BigDecimal taxableIncome;

    @Column(name = "assessable_income", nullable = false, precision = 15)
    private BigDecimal assessableIncome;

    @Column(name = "personal_income_tax", nullable = false, precision = 15)
    private BigDecimal personalIncomeTax;

    @Column(name = "net_pay", nullable = false, precision = 15)
    private BigDecimal netPay;

    /** JSON breakdown: allowance lines, salary segments, tax slices and warnings. */
    @Column(columnDefinition = "TEXT")
    private String details;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    public BigDecimal insuranceTotal() {
        return socialInsurance.add(healthInsurance).add(unemploymentInsurance);
    }
}
