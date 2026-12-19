'use client';

import { useDemoLockdown } from '@/hooks/use-demo-lockdown';
import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Settings, Bell, Save } from 'lucide-react';
import { toast } from 'sonner';
import { notificationService } from '@/services/notification';
import { useI18n } from '@/lib/i18n';

export function PersonalSettingsTab() {
  const { t } = useI18n();
  const { locked } = useDemoLockdown();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useAsyncEffect(() => {
    setMounted(true);
  }, []);

  // PERSONAL SETTINGS STATE
  const [language, setLanguage] = useState('vi');
  const [notifyLeave, setNotifyLeave] = useState(true);
  const [notifyMeeting, setNotifyMeeting] = useState(true);
  const [notifyChat, setNotifyChat] = useState(false);

  const [emailEnabled, setEmailEnabled] = useState(false);
  const [emailAvailable, setEmailAvailable] = useState(false);
  useAsyncEffect(() => {
    notificationService
      .getPreference()
      .then((pref) => {
        setEmailEnabled(pref.emailEnabled);
        setEmailAvailable(pref.emailAvailable);
      })
      .catch(() => {
        // preference unavailable; keep defaults
      });
  }, []);

  const handleToggleEmail = async (checked: boolean) => {
    setEmailEnabled(checked);
    try {
      const pref = await notificationService.updatePreference(checked);
      setEmailEnabled(pref.emailEnabled);
      toast.success(checked ? t('settings.emailNotificationsEnabled') : t('settings.emailNotificationsDisabled'));
    } catch {
      setEmailEnabled(!checked);
      toast.error(t('settings.couldNotUpdateThe'));
    }
  };

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success(t('settings.personalSettingsSavedSuccessfully'));
  };

  return (
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40 max-w-2xl animate-in fade-in duration-300">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-indigo-500" />
              <div>
                <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('settings.personalSettings')}</CardTitle>
                <CardDescription className="text-xxs text-zinc-400">{t('settings.customizeTheDisplayTheme')}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSavePersonal} className="space-y-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="theme" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.theme')}</Label>
                    <Select value={mounted ? theme : 'dark'} onValueChange={setTheme}>
                      <SelectTrigger id="theme" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950">
                        <SelectValue placeholder={t('settings.selectTheme')} />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800">
                        <SelectItem value="dark">{t('settings.darkPremium')}</SelectItem>
                        <SelectItem value="light">{t('settings.light')}</SelectItem>
                        <SelectItem value="system">{t('settings.systemDefault')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lang" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.displayLanguage')}</Label>
                    <Select value={language} onValueChange={setLanguage}>
                      <SelectTrigger id="lang" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800">
                        <SelectItem value="vi">{t('settings.vietnamese')}</SelectItem>
                        <SelectItem value="en">English</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <h4 className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Bell className="h-3.5 w-3.5" />
                    {t('settings.emailNotificationPreferences')}
                  </h4>
                  
                  <div className="space-y-3 px-1">
                    {!locked && (
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="notify-email" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.sendNotificationsByEmail')}</Label>
                        <p className="text-[10px] text-zinc-400">
                          {t('settings.receiveEmailWhenAssigned')}
                          {!emailAvailable && t('settings.theServerHasNo')}
                        </p>
                      </div>
                      <input
                        id="notify-email"
                        type="checkbox"
                        checked={emailEnabled}
                        onChange={(e) => void handleToggleEmail(e.target.checked)}
                        className="h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </div>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.leaveRequestApproval')}</Label>
                        <p className="text-[10px] text-zinc-400">{t('settings.sendANotificationWhen')}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifyLeave}
                        onChange={(e) => setNotifyLeave(e.target.checked)}
                        className="h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="flex items-center justify-between border-t border-zinc-100 dark:border-zinc-900/60 pt-3">
                      <div className="space-y-0.5">
                        <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.meetingsRoomBooking')}</Label>
                        <p className="text-[10px] text-zinc-400">{t('settings.getNotifiedOfUpcoming')}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifyMeeting}
                        onChange={(e) => setNotifyMeeting(e.target.checked)}
                        className="h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="flex items-center justify-between border-t border-zinc-100 dark:border-zinc-900/60 pt-3">
                      <div className="space-y-0.5">
                        <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.internalMessages')}</Label>
                        <p className="text-[10px] text-zinc-400">{t('settings.emailRemindersWhenYou')}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifyChat}
                        onChange={(e) => setNotifyChat(e.target.checked)}
                        className="h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-2">
                <Button type="submit" className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-2 py-4 px-6 text-xs">
                  <Save className="h-4 w-4" /> {t('settings.savePersonalPreferences')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
  );
}
