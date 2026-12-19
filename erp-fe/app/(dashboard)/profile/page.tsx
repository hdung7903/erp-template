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
import { Mail, Briefcase, Calendar, Shield, Lock, Save, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api-client';

interface MeProfile {
  fullName?: string;
  phoneNumber?: string;
  bankAccount?: string;
  identityNumber?: string;
  joinDate?: string;
}

export default function ProfilePage() {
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
      toast.error('Vui lòng nhập đầy đủ các thông tin cá nhân bắt buộc.');
      return;
    }
    try {
      setIsSavingProfile(true);
      await apiFetch('/api/v1/auth/me', {
        method: 'PUT',
        body: JSON.stringify({ fullName, phoneNumber: phone, bankAccount }),
      });
      toast.success('Cập nhật hồ sơ cá nhân thành công.');
    } catch (err) {
      console.error('Cập nhật hồ sơ thất bại', err);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword || !newPassword || !confirmPassword) {
      toast.error('Vui lòng điền đầy đủ thông tin đổi mật khẩu.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu mới và mật khẩu xác nhận không khớp nhau.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Mật khẩu mới phải chứa ít nhất 6 ký tự.');
      return;
    }

    try {
      setIsChangingPassword(true);
      await apiFetch('/api/v1/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      toast.success('Thay đổi mật khẩu tài khoản thành công. Vui lòng ghi nhớ mật khẩu mới.');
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
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Hồ sơ cá nhân</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Xem hồ sơ nhân sự chính thức của bạn, chỉnh sửa thông tin liên hệ và quản lý bảo mật mật khẩu.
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
                <Briefcase className="h-3 w-3" /> {user?.email.includes('admin') ? 'Quản trị viên hệ thống' : 'Lập trình viên Senior'}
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
                <span>Số CCCD: <strong className="font-mono text-zinc-700 dark:text-zinc-300 tracking-wider">{nationalId}</strong></span>
              </div>
              <div className="flex items-center text-zinc-500 dark:text-zinc-400 gap-2">
                <Calendar className="h-4 w-4 text-zinc-400 shrink-0" />
                <span>Ngày vào làm: <strong className="text-zinc-700 dark:text-zinc-300">{joinDate || '—'}</strong></span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right - Profile Updates and Password Forms */}
        <div className="col-span-1 md:col-span-2 space-y-6">
          {/* Edit Profile Form */}
          <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
            <CardHeader>
              <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">Cập nhật Hồ sơ</CardTitle>
              <CardDescription className="text-xxs text-zinc-400">Thay đổi thông tin liên lạc và số tài khoản nhận lương cá nhân.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="pName" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Họ và tên hiển thị</Label>
                    <Input
                      id="pName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pPhone" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Số điện thoại liên lạc</Label>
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
                    <Label htmlFor="pBank" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Ngân hàng thụ hưởng lương</Label>
                    <Input
                      id="pBank"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pAcc" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Số tài khoản nhận lương</Label>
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
                    <Save className="h-4 w-4" /> {isSavingProfile ? 'Đang lưu...' : 'Lưu thông tin thay đổi'}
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
                <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">Đổi mật khẩu bảo mật</CardTitle>
              </div>
              <CardDescription className="text-xxs text-zinc-400">Thay đổi mật khẩu định kỳ để nâng cao tính bảo mật cho tài khoản của bạn.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="oldPass" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Mật khẩu hiện tại</Label>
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
                    <Label htmlFor="newPass" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Mật khẩu mới</Label>
                    <Input
                      id="newPass"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confPass" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Xác nhận mật khẩu mới</Label>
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
                    <KeyRound className="h-4 w-4" /> {isChangingPassword ? 'Đang xử lý...' : 'Xác nhận đổi mật khẩu'}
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
