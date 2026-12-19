'use client';

import { getErrorMessage } from '@/lib/errors';
import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { fullNameSchema, emailSchema, optionalPhoneSchema, optionalCccdSchema } from '@/lib/validation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Sparkles, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { employeeService } from '@/services/hrm';
import { DEPARTMENTS, LEVELS } from './constants';
import { useI18n } from '@/lib/i18n';

interface OnboardEmployeeDialogProps {
  /** Called after a successful onboarding so the list can reload from page 1. */
  onCreated: () => void;
}

export function OnboardEmployeeDialog({ onCreated }: OnboardEmployeeDialogProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const onboard = useMutation({
    mutationFn: (req: Parameters<typeof employeeService.onboardEmployee>[0]) => employeeService.onboardEmployee(req),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['hrm', 'employees'] }),
  });
  const isSubmitting = onboard.isPending;

  // Form states
  const [fullName, setFullName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('22222222-2222-2222-2222-222222222222');
  const [role, setRole] = useState('Software Engineer');
  const [level, setLevel] = useState('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee');
  const [joinDate, setJoinDate] = useState('2026-06-01');
  const [skills, setSkills] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankName, setBankName] = useState('Techcombank');

  // Zod schema for the entire onboard form — mirrors BE OnboardEmployeeRequest @Valid constraints
  const onboardFormSchema = z.object({
    fullName: fullNameSchema,
    email: emailSchema,
    phone: optionalPhoneSchema,
    nationalId: optionalCccdSchema,
    department: z.string().min(1, t('employees.pleaseSelectADepartment')),
    role: z.string().min(1, t('employees.positionIsRequired')),
    level: z.string().min(1, t('employees.pleaseSelectALevel')),
    joinDate: z.string().min(1, t('employees.pleaseSelectAStart')),
  });

  const validateForm = (): boolean => {
    const result = onboardFormSchema.safeParse({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      nationalId: nationalId.trim() || undefined,
      department,
      role: role.trim(),
      level,
      joinDate,
    });

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((err: z.ZodIssue) => {
        const field = err.path[0] as string;
        if (field && !fieldErrors[field]) {
          fieldErrors[field] = err.message;
        }
      });
      setErrors(fieldErrors);
      return false;
    }

    setErrors({});
    return true;
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) setErrors({});
    setOpen(next);
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error(t('employees.pleaseReviewAndFill'));
      return;
    }

    try {
      await onboard.mutateAsync({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        identityNumber: nationalId.trim(),
        departmentId: department,
        levelId: level,
        joinDate,
        skills: skills ? skills.split(',').map((s) => s.trim()) : ['Office Suite'],
        bankName,
        bankAccount: bankAccount.trim(),
        roleName: role.trim() || undefined,
      });

      toast.success(t('employees.employeeOnboardedSuccessfully', { fullName }));
      setOpen(false);

      // Reset Form
      setFullName('');
      setEmail('');
      setPhone('');
      setSkills('');
      setNationalId('');
      setBankAccount('');
      setErrors({});
      onCreated();
    } catch (error) {
      toast.error(getErrorMessage(error) || t('employees.errorOnboardingEmployee'));
    }
  };

  return (
  <Dialog open={open} onOpenChange={handleOpenChange}>
    <DialogTrigger asChild>
      <Button className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-2 py-5 px-5 text-xs tracking-wider uppercase shrink-0 transition-transform active:scale-95 duration-100">
        <Plus className="h-4 w-4" /> {t('employees.onboardNewEmployee')}
      </Button>
    </DialogTrigger>
    
    <DialogContent className="sm:max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 dark:bg-zinc-950 max-h-[90vh] overflow-y-auto p-0 gap-0">
      <form onSubmit={handleAddEmployee}>
        <div className="p-6 pb-4 border-b border-zinc-100 dark:border-zinc-900/60">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-indigo-500" /> {t('employees.onboardNewEmployee2')}
            </DialogTitle>
            <DialogDescription className="text-xxs text-zinc-400">
              {t('employees.declareTheOfficialElectronic')}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6 space-y-6">
          
          {/* Section 1: Hồ sơ cá nhân */}
          <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
              {t('employees.1BasicPersonalInformation')}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="fullname" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {t('employees.fullName')} <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="fullname"
                  placeholder={t('common.johnSmith')}
                  value={fullName}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) setErrors(prev => { const copy = { ...prev }; delete copy.fullName; return copy; });
                  }}
                  className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs ${errors.fullName ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                />
                {errors.fullName && (
                  <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.fullName}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {t('login.email')} <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="a.nguyen@hdung7903.id.vn"
                  value={email}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors(prev => { const copy = { ...prev }; delete copy.email; return copy; });
                  }}
                  className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs ${errors.email ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                />
                {errors.email && (
                  <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.email}</p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {t('employees.phoneNumber')}
                </Label>
                <Input
                  id="phone"
                  placeholder={t('employees.09xxxxxxxxOptional')}
                  value={phone}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone) setErrors(prev => { const copy = { ...prev }; delete copy.phone; return copy; });
                  }}
                  className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs ${errors.phone ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                />
                {errors.phone && (
                  <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.phone}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="nationalId" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {t('employees.nationalIdCccd2')}
                </Label>
                <Input
                  id="nationalId"
                  placeholder={t('employees.001xxxxxxxxxxOptional')}
                  value={nationalId}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setNationalId(e.target.value);
                    if (errors.nationalId) setErrors(prev => { const copy = { ...prev }; delete copy.nationalId; return copy; });
                  }}
                  className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs font-mono ${errors.nationalId ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                />
                {errors.nationalId && (
                  <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.nationalId}</p>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: Vị trí công tác */}
          <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
            <h4 className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
              {t('employees.2PositionDepartment')}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="dept" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {t('employees.department2')} <span className="text-rose-500">*</span>
                </Label>
                <Select value={department} onValueChange={(val) => {
                  setDepartment(val);
                  if (errors.department) setErrors(prev => { const copy = { ...prev }; delete copy.department; return copy; });
                }}>
                  <SelectTrigger id="dept" disabled={isSubmitting} className={`w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs ${errors.department ? 'border-rose-500' : ''}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 z-[100]">
                    {DEPARTMENTS.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.department && (
                  <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.department}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {t('employees.position')} <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="role"
                  placeholder={t('common.eGFrontendDeveloper')}
                  value={role}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setRole(e.target.value);
                    if (errors.role) setErrors(prev => { const copy = { ...prev }; delete copy.role; return copy; });
                  }}
                  className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs ${errors.role ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                />
                {errors.role && (
                  <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.role}</p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="level" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {t('common.level')} <span className="text-rose-500">*</span>
                </Label>
                <Select value={level} onValueChange={(val) => {
                  setLevel(val);
                  if (errors.level) setErrors(prev => { const copy = { ...prev }; delete copy.level; return copy; });
                }}>
                  <SelectTrigger id="level" disabled={isSubmitting} className={`w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs ${errors.level ? 'border-rose-500' : ''}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 z-[100]">
                    {LEVELS.map((lvl) => (
                      <SelectItem key={lvl.id} value={lvl.id}>{lvl.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.level && (
                  <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.level}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="joinDate" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {t('employees.startDate')} <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="joinDate"
                  type="date"
                  value={joinDate}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setJoinDate(e.target.value);
                    if (errors.joinDate) setErrors(prev => { const copy = { ...prev }; delete copy.joinDate; return copy; });
                  }}
                  className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs ${errors.joinDate ? 'border-rose-500' : ''}`}
                />
                {errors.joinDate && (
                  <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.joinDate}</p>
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="skills" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('employees.skillsCommaSeparated')}</Label>
              <Input
                id="skills"
                placeholder={t('employees.eGReactNext')}
                value={skills}
                disabled={isSubmitting}
                onChange={(e) => setSkills(e.target.value)}
                className="rounded-xl w-full dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs"
              />
            </div>
          </div>

          {/* Section 3: Thông tin nhận lương */}
          <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
            <h4 className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
              {t('employees.3PaymentInformationSalary')}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="bankName" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('employees.bank')}</Label>
                <Select value={bankName} onValueChange={setBankName}>
                  <SelectTrigger id="bankName" disabled={isSubmitting} className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 z-[100]">
                    <SelectItem value="Techcombank">Techcombank</SelectItem>
                    <SelectItem value="Vietcombank">Vietcombank</SelectItem>
                    <SelectItem value="TPBank">TPBank</SelectItem>
                    <SelectItem value="MB Bank">MB Bank</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bankAcc" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {t('employees.accountNumber')}
                </Label>
                <Input
                  id="bankAcc"
                  placeholder={t('employees.enterAccountNumberOptional')}
                  value={bankAccount}
                  disabled={isSubmitting}
                  onChange={(e) => setBankAccount(e.target.value)}
                  className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs font-mono"
                />
              </div>
            </div>
          </div>

        </div>

        <div className="p-6 border-t border-zinc-100 dark:border-zinc-900/60 bg-zinc-50/50 dark:bg-zinc-950/20 flex gap-3 justify-end rounded-b-2xl">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => handleOpenChange(false)}
            className="rounded-xl px-4 text-xs font-semibold"
          >
            {t('common.cancel2')}
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 px-6 text-xs"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-500 fill-amber-500" /> {isSubmitting ? t('employees.onboarding') : t('employees.onboardOfficially')}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
  );
}
