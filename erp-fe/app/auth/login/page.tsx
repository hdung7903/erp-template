'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, Lock, Mail, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { setSessionCookie } from '@/lib/session';
import { useI18n } from '@/lib/i18n';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useDemoLockdown } from '@/hooks/use-demo-lockdown';
import { DemoLockdownBadge } from '@/components/demo-lockdown-badge';

const SHOW_DEMO_LOGIN = process.env.NEXT_PUBLIC_DEMO_LOGIN !== 'false';
const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@hdung7903.id.vn' },
  { label: 'Project Manager', email: 'pm@hdung7903.id.vn' },
  { label: 'Developer', email: 'dev@hdung7903.id.vn' },
  { label: 'HR', email: 'hr@hdung7903.id.vn' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const { locked } = useDemoLockdown();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('expired') === 'true') {
        toast.error(t('login.expiredTitle'), {
          description: t('login.expiredDesc'),
          duration: 6000,
        });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error(t('login.emailRequired'));
      return;
    }
    
    setIsLoading(true);
    const success = await login(email, password);
    
    if (success) {
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('erp_auth_token');
        if (token) await setSessionCookie(token);
      }
      router.push('/');
    } else {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async (roleEmail: string) => {
    setIsLoading(true);
    setEmail(roleEmail);
    setPassword('123456789');
    
    const success = await login(roleEmail, '123456789');
    if (success) {
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('erp_auth_token');
        if (token) await setSessionCookie(token);
      }
      router.push('/');
    } else {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-screen items-center justify-center bg-zinc-50 dark:bg-black font-sans px-4">
      <Card className="w-full max-w-md border border-zinc-200 shadow-xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950 overflow-hidden">
        <CardHeader className="space-y-2 text-center pt-8">
          <LanguageSwitcher className="justify-center" />
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-md">
            <Sparkles className="h-5 w-5 text-amber-400 fill-amber-400" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{t('login.title')}</CardTitle>
          <CardDescription className="text-xs text-zinc-400 max-w-xs mx-auto">
            {t('login.subtitle')}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-5 px-8 pb-6">
          {locked && (
            <div className="space-y-2 text-center" data-testid="demo-lockdown-notice">
              <DemoLockdownBadge />
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('lockdown.loginNotice')}</p>
            </div>
          )}
          {!locked && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('login.email')}</Label>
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
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('login.password')}</Label>
                <a href="/auth/forgot-password" className="text-xxs font-medium text-zinc-400 hover:text-zinc-600">{t('login.forgot')}</a>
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
              {isLoading ? t('login.submitting') : t('login.submit')} <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
          )}

          {(SHOW_DEMO_LOGIN || locked) && (
            <div className={`space-y-2 ${locked ? '' : 'mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800'}`}>
              <p className="text-center text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                {t('login.demoTitle')}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((a) => (
                  <Button
                    key={a.email}
                    type="button"
                    variant="outline"
                    disabled={isLoading}
                    onClick={() => handleQuickLogin(a.email)}
                    className="h-9 rounded-xl text-xs font-semibold"
                  >
                    {a.label}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
        
        {!locked && (
        <CardFooter className="bg-zinc-50 border-t border-zinc-100 py-4 text-center justify-center dark:bg-zinc-900/30 dark:border-zinc-800">
          <p className="text-xxs text-zinc-400">
            {t('login.noAccount')} <span className="font-semibold text-zinc-500 hover:text-zinc-600 cursor-pointer">{t('login.contactHr')}</span>
          </p>
        </CardFooter>
        )}
      </Card>
    </div>
  );
}
