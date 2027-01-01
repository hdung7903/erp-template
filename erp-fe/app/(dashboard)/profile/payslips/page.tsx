'use client';

import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { queryKeys } from '@/lib/query-keys';
import { payrollService } from '@/services/payroll';
import { MyPayslipList } from '@/features/payroll/my-payslips';

export default function MyPayslipsPage() {
  const { t } = useI18n();
  const { data: payslips = [], isPending } = useQuery({
    queryKey: queryKeys.payroll.mine,
    queryFn: payrollService.getMyPayslips,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t('payroll.my.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('payroll.my.subtitle')}</p>
      </div>
      {isPending ? (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
      ) : (
        <MyPayslipList payslips={payslips} onDownload={(p) => payrollService.downloadPayslip(p.id)} />
      )}
    </div>
  );
}
