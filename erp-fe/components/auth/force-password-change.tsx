'use client';

import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { apiFetch } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldAlert, KeyRound, LogOut } from 'lucide-react';
import { toast } from 'sonner';

/**
 * Full-screen mandatory password change shown right after a first-time login
 * (requirePasswordChange = true). The user cannot access the system until they
 * set a new password.
 */
export function ForcePasswordChange() {
  const { logout, clearRequirePasswordChange } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) {
      toast.error('Vui lòng điền đầy đủ mật khẩu mới và xác nhận.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('Mật khẩu mới phải có ít nhất 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp.');
      return;
    }

    try {
      setIsSubmitting(true);
      await apiFetch('/api/v1/auth/first-time-change', {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      });
      clearRequirePasswordChange();
      toast.success('Đổi mật khẩu thành công. Chào mừng bạn đến với hệ thống!');
    } catch (err) {
      console.error('Đổi mật khẩu lần đầu thất bại', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-screen items-center justify-center bg-zinc-50 dark:bg-black px-4">
      <Card className="w-full max-w-md border border-zinc-200 shadow-xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <CardHeader className="space-y-2 text-center pt-8">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-950/30">
            <ShieldAlert className="h-6 w-6 text-amber-600 dark:text-amber-500" />
          </div>
          <CardTitle className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Bắt buộc đổi mật khẩu
          </CardTitle>
          <CardDescription className="text-xs text-zinc-400 max-w-xs mx-auto">
            Đây là lần đăng nhập đầu tiên của bạn. Vì lý do bảo mật, vui lòng đặt mật khẩu mới trước khi sử dụng hệ thống.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 px-8 pb-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="newPass" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Mật khẩu mới</Label>
              <Input
                id="newPass"
                type="password"
                placeholder="Tối thiểu 8 ký tự"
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
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold py-5 gap-2"
            >
              <KeyRound className="h-4 w-4" /> {isSubmitting ? 'Đang cập nhật...' : 'Đặt mật khẩu & Tiếp tục'}
            </Button>

            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center justify-center gap-1.5 text-xxs font-medium text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 pt-1"
            >
              <LogOut className="h-3 w-3" /> Đăng xuất
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
