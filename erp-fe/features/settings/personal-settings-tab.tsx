'use client';

import { useDemoLockdown } from '@/hooks/use-demo-lockdown';
import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Settings, Bell, Save } from 'lucide-react';
import { toast } from 'sonner';
import { notificationService, type NotificationPreferenceDto } from '@/services/notification';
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

  const queryClient = useQueryClient();
  const prefKey = ['settings', 'notification-preference'];
  // Preference unavailable (error) keeps the defaults, same as before.
  const { data: pref } = useQuery({
    queryKey: prefKey,
    queryFn: () => notificationService.getPreference(),
  });
  const emailEnabled = pref?.emailEnabled ?? false;
  const emailAvailable = pref?.emailAvailable ?? false;

  const updatePref = useMutation({
    mutationFn: (checked: boolean) => notificationService.updatePreference(checked),
    // Optimistic toggle; rolled back on error.
    onMutate: async (checked) => {
      await queryClient.cancelQueries({ queryKey: prefKey });
      const previous = queryClient.getQueryData<NotificationPreferenceDto>(prefKey);
      queryClient.setQueryData<NotificationPreferenceDto>(prefKey, (p) => ({
        emailAvailable: p?.emailAvailable ?? false,
        emailEnabled: checked,
      }));
      return { previous };
    },
    onSuccess: (next, checked) => {
      queryClient.setQueryData(prefKey, next);
      toast.success(checked ? t('settings.emailNotificationsEnabled') : t('settings.emailNotificationsDisabled'));
    },
    onError: (_err, _checked, ctx) => {
      queryClient.setQueryData(prefKey, ctx?.previous);
      toast.error(t('settings.couldNotUpdateThe'));
    },
  });
  const handleToggleEmail = (checked: boolean) => updatePref.mutate(checked);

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
