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

export function PersonalSettingsTab() {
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
      toast.success(checked ? 'Đã bật nhận thông báo qua email.' : 'Đã tắt nhận thông báo qua email.');
    } catch {
      setEmailEnabled(!checked);
      toast.error('Không thể cập nhật tùy chọn email.');
    }
  };

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Lưu cấu hình cá nhân thành công.');
  };

  return (
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40 max-w-2xl animate-in fade-in duration-300">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-indigo-500" />
              <div>
                <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">Cài đặt Cá nhân</CardTitle>
                <CardDescription className="text-xxs text-zinc-400">Tùy biến giao diện hiển thị, cấu hình ngôn ngữ và các thông báo đẩy.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSavePersonal} className="space-y-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="theme" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Giao diện (Theme)</Label>
                    <Select value={mounted ? theme : 'dark'} onValueChange={setTheme}>
                      <SelectTrigger id="theme" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950">
                        <SelectValue placeholder="Chọn theme" />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800">
                        <SelectItem value="dark">Tông màu tối (Premium)</SelectItem>
                        <SelectItem value="light">Tông màu sáng</SelectItem>
                        <SelectItem value="system">Theo hệ điều hành</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lang" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Ngôn ngữ hiển thị</Label>
                    <Select value={language} onValueChange={setLanguage}>
                      <SelectTrigger id="lang" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800">
                        <SelectItem value="vi">Tiếng Việt</SelectItem>
                        <SelectItem value="en">English</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <h4 className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Bell className="h-3.5 w-3.5" />
                    Cấu hình nhận thông báo email
                  </h4>
                  
                  <div className="space-y-3 px-1">
                    {!locked && (
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="notify-email" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Gửi thông báo qua email</Label>
                        <p className="text-[10px] text-zinc-400">
                          Nhận email khi được giao issue, timesheet bị từ chối/chờ duyệt, milestone tới hạn.
                          {!emailAvailable && ' (Máy chủ chưa cấu hình SMTP nên email chưa được gửi.)'}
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
                        <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Duyệt đơn nghỉ phép</Label>
                        <p className="text-[10px] text-zinc-400">Gửi thông báo khi đơn nghỉ phép được duyệt hoặc bị từ chối.</p>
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
                        <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Lịch họp & Đặt phòng</Label>
                        <p className="text-[10px] text-zinc-400">Nhận lịch hẹn họp phòng vật lý hoặc phòng Meet sắp diễn ra.</p>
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
                        <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Tin nhắn nội bộ</Label>
                        <p className="text-[10px] text-zinc-400">Nhắc nhở email khi được gắn thẻ hoặc nhận tin nhắn mới lúc offline.</p>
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
                  <Save className="h-4 w-4" /> Lưu tùy chọn cá nhân
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
  );
}
