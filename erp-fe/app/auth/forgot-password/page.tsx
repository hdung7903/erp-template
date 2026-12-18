'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, Mail, ArrowLeft, Send } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error('Vui lòng điền email của bạn.');
      return;
    }
    setSent(true);
    toast.success('Hệ thống đã gửi liên kết đặt lại mật khẩu tới email ' + email);
  };

  return (
    <div className="flex min-h-screen w-screen items-center justify-center bg-zinc-50 dark:bg-black font-sans px-4">
      <Card className="w-full max-w-md border border-zinc-200 shadow-xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950 overflow-hidden">
        <CardHeader className="space-y-2 text-center pt-8">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-md">
            <Sparkles className="h-5 w-5 text-amber-400 fill-amber-400" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Quên mật khẩu</CardTitle>
          <CardDescription className="text-xs text-zinc-400 max-w-xs mx-auto">
            Nhập email tài khoản ERP của bạn, chúng tôi sẽ gửi liên kết khôi phục mật khẩu.
          </CardDescription>
        </CardHeader>

        <CardContent className="px-8 pb-6">
          {!sent ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Email khôi phục</Label>
                <div className="relative">
                  <Mail className="absolute top-3 left-3 h-4 w-4 text-zinc-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@hdung7903.id.vn"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9 rounded-xl dark:border-zinc-800 dark:bg-zinc-950"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold py-5 gap-2"
              >
                <Send className="h-4 w-4" /> Gửi liên kết khôi phục
              </Button>
            </form>
          ) : (
            <div className="text-center py-6 space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400 mx-auto">
                <Send className="h-6 w-6" />
              </div>
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Đã gửi email khôi phục</h4>
                <p className="text-xxs text-zinc-400 leading-normal max-w-xs mx-auto">
                  Hãy kiểm tra hộp thư đến của email <span className="font-semibold text-zinc-900 dark:text-zinc-100">{email}</span> để làm theo hướng dẫn tiếp theo.
                </p>
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="bg-zinc-50 border-t border-zinc-100 py-4 text-center justify-center dark:bg-zinc-900/30 dark:border-zinc-800">
          <Link href="/auth/login" className="text-xxs font-semibold text-zinc-500 hover:text-zinc-700 flex items-center gap-1.5">
            <ArrowLeft className="h-3.5 w-3.5" /> Quay lại trang Đăng nhập
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
