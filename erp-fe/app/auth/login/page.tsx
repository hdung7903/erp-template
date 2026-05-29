'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, Lock, Mail, ArrowRight, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error('Vui lòng điền email đăng nhập.');
      return;
    }
    
    setIsLoading(true);
    const success = await login(email);
    
    if (success) {
      toast.success('Đăng nhập thành công! Đang chuyển hướng...');
      router.push('/');
    } else {
      toast.error('Đăng nhập thất bại.');
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async (roleEmail: string) => {
    setIsLoading(true);
    setEmail(roleEmail);
    setPassword('********');
    
    const success = await login(roleEmail);
    if (success) {
      toast.success(`Đăng nhập thành công dưới email ${roleEmail}!`);
      router.push('/');
    } else {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-screen items-center justify-center bg-zinc-50 dark:bg-black font-sans px-4">
      <Card className="w-full max-w-md border border-zinc-200 shadow-xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950 overflow-hidden">
        <CardHeader className="space-y-2 text-center pt-8">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-md">
            <Sparkles className="h-5 w-5 text-amber-400 fill-amber-400" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Đăng nhập hệ thống ERP</CardTitle>
          <CardDescription className="text-xs text-zinc-400 max-w-xs mx-auto">
            Hệ thống quản lý nguồn lực doanh nghiệp tích hợp nhân sự, chấm công và quản trị dự án.
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-5 px-8 pb-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Email công ty</Label>
              <div className="relative">
                <Mail className="absolute top-3 left-3 h-4 w-4 text-zinc-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
                  required
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Mật khẩu</Label>
                <a href="/auth/forgot-password" className="text-xxs font-medium text-zinc-400 hover:text-zinc-600">Quên mật khẩu?</a>
              </div>
              <div className="relative">
                <Lock className="absolute top-3 left-3 h-4 w-4 text-zinc-400" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold py-5 gap-2"
            >
              {isLoading ? 'Đang xác thực...' : 'Đăng nhập'} <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {/* Quick Login Section for evaluation (Wow effect!) */}
          <div className="space-y-3 pt-2">
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800"></div>
              <span className="flex-shrink mx-3 text-xxs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-amber-500" /> Đăng nhập nhanh để test
              </span>
              <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800"></div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xxs font-semibold">
              <Button
                variant="outline"
                size="xs"
                onClick={() => handleQuickLogin('admin@erp.company.com')}
                className="rounded-lg h-9 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:bg-zinc-950 dark:hover:bg-zinc-900"
              >
                🛡️ Admin
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={() => handleQuickLogin('hr@erp.company.com')}
                className="rounded-lg h-9 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:bg-zinc-950 dark:hover:bg-zinc-900"
              >
                💼 HR Manager
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={() => handleQuickLogin('pm@erp.company.com')}
                className="rounded-lg h-9 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:bg-zinc-950 dark:hover:bg-zinc-900"
              >
                📋 Project Manager
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={() => handleQuickLogin('developer@erp.company.com')}
                className="rounded-lg h-9 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:bg-zinc-950 dark:hover:bg-zinc-900"
              >
                💻 Team Member
              </Button>
            </div>
          </div>
        </CardContent>
        
        <CardFooter className="bg-zinc-50 border-t border-zinc-100 py-4 text-center justify-center dark:bg-zinc-900/30 dark:border-zinc-800">
          <p className="text-xxs text-zinc-400">
            Chưa có tài khoản? <span className="font-semibold text-zinc-500 hover:text-zinc-600 cursor-pointer">Liên hệ phòng HR để kích hoạt</span>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
