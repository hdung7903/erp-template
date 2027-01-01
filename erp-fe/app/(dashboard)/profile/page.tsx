'use client';

import { useDemoLockdown } from '@/hooks/use-demo-lockdown';
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import Link from 'next/link';
import { Mail, Briefcase, Calendar, Shield, Lock, Save, KeyRound, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';

interface MeProfile {
  fullName?: string;
  phoneNumber?: string;
  bankAccount?: string;
  identityNumber?: string;
  joinDate?: string;
}

export default function ProfilePage() {
  const { t } = useI18n();
  const { locked } = useDemoLockdown();
  const { user, currentRole } = useAuth();

  // Profile Edit State
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankName, setBankName] = useState('Techcombank');
  const [nationalId, setNationalId] = useState(''); // Read-only for security
  const [joinDate, setJoinDate] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Password Change State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    apiFetch<MeProfile>('/api/v1/auth/me', { showErrorToast: false })
      .then((p) => {
        if (!p) return;
        setFullName(p.fullName || '');
        setPhone(p.phoneNumber || '');
        setBankAccount(p.bankAccount || '');
        setNationalId(p.identityNumber || '');
        setJoinDate(p.joinDate || '');
      })
      .catch((e) => console.error('Không thể tải hồ sơ cá nhân', e));
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phone || !bankAccount) {
      toast.error(t('profile.pleaseFillInAll'));
      return;
    }
    try {
      setIsSavingProfile(true);
      await apiFetch('/api/v1/auth/me', {
        method: 'PUT',
        body: JSON.stringify({ fullName, phoneNumber: phone, bankAccount }),
      });
      toast.success(t('profile.personalProfileUpdatedSuccessfully'));
    } catch (err) {
      console.error('Cập nhật hồ sơ thất bại', err);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword || !newPassword || !confirmPassword) {
      toast.error(t('profile.pleaseFillInAll2'));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t('profile.theNewPasswordAnd'));
      return;
    }
    if (newPassword.length < 6) {
      toast.error(t('profile.theNewPasswordMust'));
      return;
    }

    try {
      setIsChangingPassword(true);
      await apiFetch('/api/v1/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      toast.success(t('profile.accountPasswordChangedSuccessfully'));
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      // error toast already shown by apiFetch
      console.error('Đổi mật khẩu thất bại', err);
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{t('header.profile')}</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t('profile.viewYourOfficialEmployee')}
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left Card - Session User Profile Summary */}
        <Card className="col-span-1 dark:border-zinc-800 dark:bg-zinc-950/40 h-fit">
          <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-4">
            <div className="relative">
              <Avatar className="h-20 w-20 border-2 border-zinc-100 dark:border-zinc-800">
                <AvatarImage src={user?.avatarUrl} alt={fullName} />
                <AvatarFallback className="text-2xl font-bold bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                  {fullName.split(' ').pop()?.charAt(0)}
                </AvatarFallback>
              </Avatar>
            </div>
            
            <div className="space-y-1">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">{fullName}</h3>
              <p className="text-xxs text-zinc-400 dark:text-zinc-500 font-medium flex items-center justify-center gap-1">
                <Briefcase className="h-3 w-3" /> {user?.email.includes('admin') ? t('profile.systemAdministrator') : t('profile.seniorDeveloper')}
              </p>
              <Badge className="bg-zinc-100 text-zinc-700 hover:bg-zinc-200 border-none shadow-none font-semibold text-[10px] py-0.5 px-2 mt-1.5 dark:bg-zinc-900 dark:text-zinc-400">
                {currentRole}
              </Badge>
            </div>

            <div className="w-full space-y-3.5 text-left border-t border-zinc-100 dark:border-zinc-900/60 pt-4 text-xs">
              <div className="flex items-center text-zinc-500 dark:text-zinc-400 gap-2">
                <Mail className="h-4 w-4 text-zinc-400 shrink-0" />
                <span className="truncate">{user?.email}</span>
              </div>
              <div className="flex items-center text-zinc-500 dark:text-zinc-400 gap-2">
                <Shield className="h-4 w-4 text-zinc-400 shrink-0" />
                <span>{t('profile.nationalId')} <strong className="font-mono text-zinc-700 dark:text-zinc-300 tracking-wider">{nationalId}</strong></span>
              </div>
              <div className="flex items-center text-zinc-500 dark:text-zinc-400 gap-2">
                <Calendar className="h-4 w-4 text-zinc-400 shrink-0" />
                <span>{t('profile.startDate')} <strong className="text-zinc-700 dark:text-zinc-300">{joinDate || '—'}</strong></span>
              </div>
            </div>
            <Link
              href="/profile/payslips"
              className="w-full flex items-center gap-2 rounded-md border border-zinc-100 dark:border-zinc-900/60 p-3 text-left text-xs hover:bg-zinc-50 dark:hover:bg-zinc-900/60"
            >
              <Wallet className="h-4 w-4 text-zinc-500 shrink-0" />
              <span className="flex-1">
                <strong className="block text-zinc-800 dark:text-zinc-200">{t('payroll.my.title')}</strong>
                <span className="text-zinc-500 dark:text-zinc-400">{t('payroll.my.link')}</span>
              </span>
            </Link>
          </CardContent>
        </Card>

        {/* Right - Profile Updates and Password Forms */}
        <div className="col-span-1 md:col-span-2 space-y-6">
          {/* Edit Profile Form */}
          <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
            <CardHeader>
              <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('profile.updateProfile')}</CardTitle>
              <CardDescription className="text-xxs text-zinc-400">{t('profile.changeYourContactInformation')}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="pName" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('profile.displayFullName')}</Label>
                    <Input
                      id="pName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pPhone" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('profile.contactPhoneNumber')}</Label>
                    <Input
                      id="pPhone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-zinc-100 dark:border-zinc-900/60 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="pBank" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('profile.salaryBeneficiaryBank')}</Label>
                    <Input
                      id="pBank"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pAcc" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('profile.salaryAccountNumber')}</Label>
                    <Input
                      id="pAcc"
                      value={bankAccount}
                      onChange={(e) => setBankAccount(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={isSavingProfile} className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-2 py-4 px-6 text-xs">
                    <Save className="h-4 w-4" /> {isSavingProfile ? t('common.saving') : t('profile.saveChanges')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Change Password Form */}
          {!locked && (
          <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
            <CardHeader>
              <div className="flex items-center gap-1.5">
                <Lock className="h-4.5 w-4.5 text-zinc-500" />
                <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('profile.changeSecurityPassword')}</CardTitle>
              </div>
              <CardDescription className="text-xxs text-zinc-400">{t('profile.changeYourPasswordPeriodically')}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="oldPass" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('profile.currentPassword')}</Label>
                  <Input
                    id="oldPass"
                    type="password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="newPass" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('common.newPassword')}</Label>
                    <Input
                      id="newPass"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confPass" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('common.confirmNewPassword')}</Label>
                    <Input
                      id="confPass"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={isChangingPassword} className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-2 py-4 px-6 text-xs">
                    <KeyRound className="h-4 w-4" /> {isChangingPassword ? t('common.processing') : t('profile.confirmPasswordChange')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
          )}
        </div>
      </div>
    </div>
  );
}
