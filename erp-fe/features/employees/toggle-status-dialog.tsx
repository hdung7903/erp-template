'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { UserCheck, ShieldAlert } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export interface ToggleStatusAction {
  empId: string;
  fullName: string;
  currentStatus: 'ACTIVE' | 'INACTIVE';
}

interface ToggleStatusDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  confirmAction: ToggleStatusAction | null;
  isSubmitting: boolean;
  onConfirm: () => void;
}

export function ToggleStatusDialog({ open, onOpenChange, confirmAction, isSubmitting, onConfirm }: ToggleStatusDialogProps) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md p-6 shadow-xl animate-in fade-in zoom-in-95 duration-200">
        <DialogHeader className="space-y-3">
          <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
            confirmAction?.currentStatus === 'ACTIVE'
              ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400'
              : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400'
          }`}>
            {confirmAction?.currentStatus === 'ACTIVE' ? (
              <ShieldAlert className="h-6 w-6" />
            ) : (
              <UserCheck className="h-6 w-6" />
            )}
          </div>
          <DialogTitle className="text-center text-base font-bold text-zinc-900 dark:text-zinc-50">
            {confirmAction?.currentStatus === 'ACTIVE' ? t('employees.confirmAccountLock') : t('employees.confirmActivation')}
          </DialogTitle>
          <DialogDescription className="text-center text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            {confirmAction?.currentStatus === 'ACTIVE' ? (
              <>
                {t('employees.confirmLockPrefix')}{' '}
                <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">{confirmAction?.fullName}</strong>{t('employees.thisEmployeeWillNot')}
              </>
            ) : (
              <>
                {t('employees.confirmRestorePrefix')}{' '}
                <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">{confirmAction?.fullName}</strong>?
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-3 justify-center mt-6">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
            className="rounded-xl flex-1 text-xs font-semibold h-10 border-zinc-200 dark:border-zinc-800"
          >
            {t('common.cancel2')}
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={`rounded-xl flex-1 text-xs font-bold h-10 text-white ${
              confirmAction?.currentStatus === 'ACTIVE'
                ? 'bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600'
                : 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600'
            }`}
          >
            {isSubmitting ? t('common.processing') : confirmAction?.currentStatus === 'ACTIVE' ? t('employees.lockAccount') : t('employees.activate')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
