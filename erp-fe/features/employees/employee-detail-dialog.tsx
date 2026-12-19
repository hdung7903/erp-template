'use client';

import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Building, Calendar, Shield, CreditCard, Award } from 'lucide-react';
import { EmployeeDto } from '@/services/hrm';
import { useI18n } from '@/lib/i18n';

interface EmployeeDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: EmployeeDto | null;
  isSubmitting: boolean;
  onToggleStatus: (empId: string, fullName: string, currentStatus: 'ACTIVE' | 'INACTIVE') => void;
}

export function EmployeeDetailDialog({ open, onOpenChange, employee, isSubmitting, onToggleStatus }: EmployeeDetailDialogProps) {
  const { t } = useI18n();
  const { currentRole, hasPermission } = useAuth();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 dark:bg-zinc-950 p-6">
        {employee && (
          <div>
            <DialogHeader className="flex flex-row items-center gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-900/60">
              <Avatar className="h-16 w-16 border-2 border-zinc-100 dark:border-zinc-800">
                <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(employee.fullName)}`} alt={employee.fullName} />
                <AvatarFallback className="bg-zinc-100 font-bold text-lg dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                  {employee.fullName.split(' ').pop()?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <DialogTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{employee.fullName}</DialogTitle>
                  {employee.status === 'ACTIVE' ? (
                    <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border-none shadow-none font-bold text-[8px] py-0.2 px-1.5 dark:bg-emerald-950/20 dark:text-emerald-400">
                      Active
                    </Badge>
                  ) : (
                    <Badge className="bg-rose-50 text-rose-700 hover:bg-rose-50 border-none shadow-none font-bold text-[8px] py-0.2 px-1.5 dark:bg-rose-950/20 dark:text-rose-400 animate-pulse">
                      Inactive
                    </Badge>
                  )}
                </div>
                <p className="text-xxs text-zinc-400 dark:text-zinc-500 font-medium">{employee.level || t('common.notUpdated')} • {employee.role || t('common.notUpdated')}</p>
              </div>
            </DialogHeader>

            <div className="py-6 space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1 tracking-wider">
                    <Shield className="h-3.5 w-3.5 text-zinc-400" /> {t('employees.nationalIdCccd')}
                  </span>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-300 font-mono tracking-wider">{employee.identityNumber}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1 tracking-wider">
                    <Calendar className="h-3.5 w-3.5 text-zinc-400" /> {t('employees.onboardingDate')}
                  </span>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-300">{employee.joinDate}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-zinc-100 dark:border-zinc-900/60 pt-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1 tracking-wider">
                    <CreditCard className="h-3.5 w-3.5 text-zinc-400" /> {t('employees.bankAccount')}
                  </span>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-300 font-mono">{employee.bankAccount}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1 tracking-wider">
                    <Building className="h-3.5 w-3.5 text-zinc-400" /> {t('employees.bank')}
                  </span>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-300">{employee.bankName}</span>
                </div>
              </div>

              <div className="space-y-2 border-t border-zinc-100 dark:border-zinc-900/60 pt-4">
                <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1 tracking-wider">
                  <Award className="h-3.5 w-3.5 text-zinc-400" /> {t('employees.professionalSkills')}
                </span>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {employee.skills && employee.skills.map((skill, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xxs px-2.5 py-0.5 border-none shadow-none font-semibold text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            {/* Action buttons inside Detail dialog */}
            <div className="flex gap-2 justify-end border-t border-zinc-100 dark:border-zinc-900/60 pt-4 mt-2">
              {(currentRole === 'ADMIN' || hasPermission('HRM_WRITE')) && (
                <Button
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => onToggleStatus(employee.id, employee.fullName, employee.status)}
                  className={`text-xxs h-9 rounded-xl font-bold transition-all px-4 ${
                    employee.status === 'ACTIVE'
                      ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 hover:text-rose-800 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/50'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50'
                  }`}
                >
                  {isSubmitting ? (
                    t('common.processing')
                  ) : employee.status === 'ACTIVE' ? (
                    <>{t('employees.lockAccountInactive')}</>
                  ) : (
                    <>{t('employees.activateAccountActive')}</>
                  )}
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="text-xxs h-9 rounded-xl font-bold px-4 border-zinc-200 dark:border-zinc-800"
              >
                {t('common.close')}
              </Button>
            </div>

          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
