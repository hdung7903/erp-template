'use client';

import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useI18n } from '@/lib/i18n';
import { formatDays, formatVnd, matchesEmployee } from '@/lib/payroll';
import type { PayslipDto } from '@/services/payroll';
import { PayslipBreakdown } from './payslip-breakdown';

interface PayslipReviewTableProps {
  payslips: PayslipDto[];
  onDownload: (id: string) => void;
}

/** One row per employee; a row expands to the full breakdown. */
export function PayslipReviewTable({ payslips, onDownload }: PayslipReviewTableProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const rows = payslips.filter((p) => matchesEmployee(p, query));

  return (
    <div className="space-y-3">
      <Input
        type="search"
        placeholder={t('payroll.search')}
        aria-label={t('payroll.search')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="max-w-xs"
      />
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8" />
              <TableHead>{t('payroll.col.employee')}</TableHead>
              <TableHead className="text-right">{t('payroll.col.days')}</TableHead>
              <TableHead className="text-right">{t('payroll.col.gross')}</TableHead>
              <TableHead className="text-right">{t('payroll.col.insurance')}</TableHead>
              <TableHead className="text-right">{t('payroll.col.pit')}</TableHead>
              <TableHead className="text-right">{t('payroll.col.deductions')}</TableHead>
              <TableHead className="text-right">{t('payroll.col.net')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">{t('payroll.noPayslips')}</TableCell></TableRow>
            )}
            {rows.map((p) => {
              const expanded = open === p.id;
              return (
                <React.Fragment key={p.id}>
                  <TableRow className="cursor-pointer" onClick={() => setOpen(expanded ? null : p.id)}>
                    <TableCell>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-label={t(expanded ? 'payroll.hideDetails' : 'payroll.showDetails', { name: p.employeeName })}
                        className="flex items-center"
                        onClick={(e) => { e.stopPropagation(); setOpen(expanded ? null : p.id); }}
                      >
                        {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </button>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 font-medium">
                        {p.employeeName}
                        {p.warnings.length > 0 && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" aria-hidden />}
                      </div>
                      <div className="text-xs text-muted-foreground">{p.departmentName ?? p.employeeEmail}</div>
                    </TableCell>
                    <TableCell className="text-right font-mono">{formatDays(p.payableDays)}/{formatDays(p.standardDays)}</TableCell>
                    <TableCell className="text-right font-mono">{formatVnd(p.grossIncome)}</TableCell>
                    <TableCell className="text-right font-mono">{formatVnd(p.insuranceTotal)}</TableCell>
                    <TableCell className="text-right font-mono">{formatVnd(p.personalIncomeTax)}</TableCell>
                    <TableCell className="text-right font-mono">{formatVnd(p.deductionTotal)}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">{formatVnd(p.netPay)}</TableCell>
                  </TableRow>
                  {expanded && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={8} className="bg-muted/30 p-4 whitespace-normal">
                        <PayslipBreakdown payslip={p} onDownload={() => onDownload(p.id)} />
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
