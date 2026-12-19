'use client';

import { useDemoLockdown } from '@/hooks/use-demo-lockdown';
import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Building2, Clock, Globe, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { settingsService } from '@/services/settings';

export function SystemSettingsTab() {
  const { locked } = useDemoLockdown();
  const { currentRole } = useAuth();
  const isAdmin = currentRole === 'ADMIN';

  // SYSTEM SETTINGS STATE
  const [companyName, setCompanyName] = useState('hdung7903');
  const [sessionTimeout, setSessionTimeout] = useState('30');
  const [allowedIp, setAllowedIp] = useState('192.168.1.12, 172.16.8.54');
  const [maintenanceMode, setMaintenanceMode] = useState('ACTIVE');
  
  // SYSTEM WORKING HOURS CONFIG STATE
  const [workingConfig, setWorkingConfig] = useState({
    startHour: '08:00',
    endHour: '17:00',
    lunchStart: '12:00',
    lunchEnd: '13:00',
    workdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  });

  // SYSTEM SERVER & SMTP CONFIG STATE
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpUser, setSmtpUser] = useState('erp-system@hdung7903.id.vn');
  const [smtpPass, setSmtpPass] = useState('••••••••••••');
  const [smtpSecure, setSmtpSecure] = useState('STARTTLS');
  const [showSmtpPass, setShowSmtpPass] = useState(false);

  const [serverPort, setServerPort] = useState('8080');
  const [maxUpload, setMaxUpload] = useState('50');
  const [forceSsl, setForceSsl] = useState(true);

  useAsyncEffect(() => {
      const stored = localStorage.getItem('erp_system_working_config');
      if (stored) {
        try {
          setWorkingConfig(JSON.parse(stored));
        } catch (e) {
          console.error(e);
        }
      }

      const storedCompanyName = localStorage.getItem('erp_system_company_name');
      if (storedCompanyName) setCompanyName(storedCompanyName);
      
      const storedSession = localStorage.getItem('erp_system_session_timeout');
      if (storedSession) setSessionTimeout(storedSession);
      
      const storedMaintenance = localStorage.getItem('erp_system_maintenance_mode');
      if (storedMaintenance) setMaintenanceMode(storedMaintenance);

      const storedIp = localStorage.getItem('erp_system_allowed_ip');
      if (storedIp) setAllowedIp(storedIp);

      const storedServer = localStorage.getItem('erp_system_server_config');
      if (storedServer) {
        try {
          const config = JSON.parse(storedServer);
          if (config.smtpHost) setSmtpHost(config.smtpHost);
          if (config.smtpPort) setSmtpPort(config.smtpPort);
          if (config.smtpUser) setSmtpUser(config.smtpUser);
          if (config.smtpSecure) setSmtpSecure(config.smtpSecure);
          if (config.serverPort) setServerPort(config.serverPort);
          if (config.maxUpload) setMaxUpload(config.maxUpload);
          if (config.forceSsl !== undefined) setForceSsl(config.forceSsl);
        } catch (e) {
          console.error(e);
        }
      }
  }, []);

  // Load system configs from backend (source of truth) for admins
  useEffect(() => {
    if (!isAdmin) return;
    settingsService.getConfigs()
      .then((cfg) => {
        if (!cfg) return;
        if (cfg.company_name) setCompanyName(cfg.company_name);
        if (cfg.session_timeout) setSessionTimeout(cfg.session_timeout);
        if (cfg.maintenance_mode) setMaintenanceMode(cfg.maintenance_mode);
        if (cfg.allowed_ip) setAllowedIp(cfg.allowed_ip);
        if (cfg.working_config) {
          try { setWorkingConfig(JSON.parse(cfg.working_config)); } catch { /* ignore */ }
        }
        if (cfg.smtp_host) setSmtpHost(cfg.smtp_host);
        if (cfg.smtp_port) setSmtpPort(cfg.smtp_port);
        if (cfg.smtp_user) setSmtpUser(cfg.smtp_user);
        if (cfg.smtp_secure) setSmtpSecure(cfg.smtp_secure);
        if (cfg.server_port) setServerPort(cfg.server_port);
        if (cfg.max_upload) setMaxUpload(cfg.max_upload);
        if (cfg.force_ssl !== undefined) setForceSsl(cfg.force_ssl === 'true');
      })
      .catch((e) => console.error('Không thể tải cấu hình hệ thống từ máy chủ', e));
   
  }, [isAdmin]);

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error('Bạn không có thẩm quyền cấu hình tham số hệ thống.');
      return;
    }
    localStorage.setItem('erp_system_company_name', companyName);
    localStorage.setItem('erp_system_session_timeout', sessionTimeout);
    localStorage.setItem('erp_system_maintenance_mode', maintenanceMode);
    try {
      await settingsService.updateConfigs({
        company_name: companyName,
        session_timeout: sessionTimeout,
        maintenance_mode: maintenanceMode,
      });
      toast.success('Cập nhật cấu hình Vận hành & Doanh nghiệp thành công.');
    } catch (err) {
      console.error('Lưu cấu hình thất bại', err);
    }
  };

  const handleSaveWorkingHours = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error('Bạn không có thẩm quyền cấu hình tham số hệ thống.');
      return;
    }
    localStorage.setItem('erp_system_working_config', JSON.stringify(workingConfig));
    try {
      await settingsService.updateConfigs({
        working_config: JSON.stringify(workingConfig),
      });
      toast.success('Cập nhật khung giờ làm việc và ma trận lịch tuần thành công.');
    } catch (err) {
      console.error('Lưu cấu hình thất bại', err);
    }
  };

  const handleSaveNetworkSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error('Bạn không có thẩm quyền cấu hình tham số hệ thống.');
      return;
    }
    localStorage.setItem('erp_system_allowed_ip', allowedIp);
    const serverConfig = {
      smtpHost, smtpPort, smtpUser, smtpSecure, serverPort, maxUpload, forceSsl
    };
    localStorage.setItem('erp_system_server_config', JSON.stringify(serverConfig));
    try {
      await settingsService.updateConfigs({
        allowed_ip: allowedIp,
        server_port: serverPort,
        max_upload: maxUpload,
        force_ssl: String(forceSsl),
      });
      toast.success('Cập nhật cấu hình Mạng & Bảo mật máy chủ thành công.');
    } catch (err) {
      console.error('Lưu cấu hình thất bại', err);
    }
  };

  const handleSaveSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error('Bạn không có thẩm quyền cấu hình tham số hệ thống.');
      return;
    }
    const serverConfig = {
      smtpHost, smtpPort, smtpUser, smtpSecure, serverPort, maxUpload, forceSsl
    };
    localStorage.setItem('erp_system_server_config', JSON.stringify(serverConfig));
    try {
      const payload: Record<string, string> = {
        smtp_host: smtpHost,
        smtp_port: smtpPort,
        smtp_user: smtpUser,
        smtp_secure: smtpSecure,
      };
      // Only persist the password if it was actually changed (not the masked placeholder)
      if (smtpPass && !smtpPass.includes('•')) {
        payload.smtp_pass = smtpPass;
      }
      await settingsService.updateConfigs(payload);
      toast.success('Cập nhật cấu hình Máy chủ Gửi thư (SMTP) thành công.');
    } catch (err) {
      console.error('Lưu cấu hình thất bại', err);
    }
  };

  return (
        <div className="space-y-6 max-w-4xl animate-in fade-in duration-300">
          
          {/* Card 1: Cấu hình Vận hành & Doanh nghiệp */}
          <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-500/10 rounded-lg text-amber-600 dark:text-amber-400">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">Cấu hình Vận hành & Doanh nghiệp</CardTitle>
                  <CardDescription className="text-xxs text-zinc-400">Thiết lập các thông số cơ bản cho việc vận hành hệ thống ERP.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveGeneral} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Tên doanh nghiệp hiển thị</Label>
                  <Input
                    id="companyName"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="session" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Thời gian tự động đăng xuất (Phút)</Label>
                    <Input
                      id="session"
                      type="number"
                      value={sessionTimeout}
                      onChange={(e) => setSessionTimeout(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sysStatus" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Trạng thái hoạt động</Label>
                    <Select value={maintenanceMode} onValueChange={setMaintenanceMode}>
                      <SelectTrigger id="sysStatus" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xs">
                        <SelectItem value="ACTIVE">Hoạt động bình thường</SelectItem>
                        <SelectItem value="MAINTENANCE">Bảo trì hệ thống</SelectItem>
                        <SelectItem value="READ_ONLY">Chế độ Chỉ đọc</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex gap-4 pt-2">
                  <Button type="submit" className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 py-2.5 px-4 text-xs">
                    <Save className="h-4 w-4" /> Lưu vận hành
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Card 2: Cấu hình Thời gian & Lịch làm việc */}
          <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-600 dark:text-indigo-400">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">Cấu hình Thời gian & Lịch làm việc</CardTitle>
                  <CardDescription className="text-xxs text-zinc-400">Quy chuẩn khung giờ hành chính và ngày làm việc tuần của công ty.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveWorkingHours} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="startHour" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Giờ bắt đầu làm việc</Label>
                    <Input
                      id="startHour"
                      type="time"
                      value={workingConfig.startHour}
                      onChange={(e) => setWorkingConfig({ ...workingConfig, startHour: e.target.value })}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="endHour" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Giờ kết thúc làm việc</Label>
                    <Input
                      id="endHour"
                      type="time"
                      value={workingConfig.endHour}
                      onChange={(e) => setWorkingConfig({ ...workingConfig, endHour: e.target.value })}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="lunchStart" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Giờ nghỉ trưa bắt đầu</Label>
                    <Input
                      id="lunchStart"
                      type="time"
                      value={workingConfig.lunchStart}
                      onChange={(e) => setWorkingConfig({ ...workingConfig, lunchStart: e.target.value })}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lunchEnd" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Giờ nghỉ trưa kết thúc</Label>
                    <Input
                      id="lunchEnd"
                      type="time"
                      value={workingConfig.lunchEnd}
                      onChange={(e) => setWorkingConfig({ ...workingConfig, lunchEnd: e.target.value })}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Ma trận ngày làm việc trong tuần</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                    {[
                      { id: 'Mon', label: 'Thứ 2' },
                      { id: 'Tue', label: 'Thứ 3' },
                      { id: 'Wed', label: 'Thứ 4' },
                      { id: 'Thu', label: 'Thứ 5' },
                      { id: 'Fri', label: 'Thứ 6' },
                      { id: 'Sat', label: 'Thứ 7' },
                      { id: 'Sun', label: 'CN' },
                    ].map((day) => {
                      const isWorking = workingConfig.workdays.includes(day.id);
                      return (
                        <button
                          key={day.id}
                          type="button"
                          onClick={() => {
                            const isWorking = workingConfig.workdays.includes(day.id);
                            const newWorkdays = isWorking
                              ? workingConfig.workdays.filter(d => d !== day.id)
                              : [...workingConfig.workdays, day.id];
                            setWorkingConfig({ ...workingConfig, workdays: newWorkdays });
                          }}
                          className={`py-3 px-1 rounded-xl border text-xs font-bold transition-all text-center flex flex-col items-center justify-center gap-1 cursor-pointer select-none ${
                            isWorking
                              ? 'bg-indigo-500/10 border-indigo-500 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400'
                              : 'border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-600 bg-transparent hover:border-zinc-300 dark:hover:border-zinc-700'
                          }`}
                        >
                          <span>{day.label}</span>
                          <span className={`h-1.5 w-1.5 rounded-full ${isWorking ? 'bg-indigo-500 dark:bg-indigo-400' : 'bg-zinc-300 dark:bg-zinc-800'}`} />
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-zinc-400">
                    Bật các ngày làm việc chính thức của doanh nghiệp. Các ngày nghỉ cuối tuần sẽ được tự động loại bỏ khi tính toán số ngày nghỉ phép thực tế của nhân sự.
                  </p>
                </div>

                <div className="flex gap-4 pt-2">
                  <Button type="submit" className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 py-2.5 px-4 text-xs">
                    <Save className="h-4 w-4" /> Lưu lịch làm việc
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Card 3: Cấu hình Mạng & Bảo mật Server */}
          <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-600 dark:text-emerald-400">
                  <Globe className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">Cấu hình Mạng & Bảo mật Server</CardTitle>
                  <CardDescription className="text-xxs text-zinc-400">Quản lý định tuyến IP, cổng chạy dịch vụ Backend và thiết lập bảo vệ SSL.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveNetworkSecurity} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="allowedIp" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">IP mạng văn phòng được phép chấm công</Label>
                  <Input
                    id="allowedIp"
                    value={allowedIp}
                    onChange={(e) => setAllowedIp(e.target.value)}
                    className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 font-mono text-xs"
                    placeholder="Ví dụ: 192.168.1.12, 172.16.8.54"
                  />
                  <p className="text-[10px] text-zinc-400">
                    Phân tách bằng dấu phẩy. Các IP này sẽ được sử dụng để validate vị trí punch-in/out của nhân viên.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="serverPort" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Cổng chạy Backend (Server Port)</Label>
                    <Input
                      id="serverPort"
                      value={serverPort}
                      onChange={(e) => setServerPort(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 font-mono text-xs"
                      placeholder="Ví dụ: 8080"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maxUpload" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Kích thước tải lên tối đa (MB)</Label>
                    <Input
                      id="maxUpload"
                      type="number"
                      value={maxUpload}
                      onChange={(e) => setMaxUpload(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 font-mono text-xs"
                      placeholder="Ví dụ: 50"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-zinc-100 dark:border-zinc-900/60 pt-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="forceSsl" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 cursor-pointer">
                      <Lock className="h-3.5 w-3.5 text-indigo-500" />
                      Bắt buộc bảo mật SSL/TLS (HTTPS)
                    </Label>
                    <p className="text-[10px] text-zinc-400">Tự động chuyển hướng toàn bộ lưu lượng không an toàn HTTP sang HTTPS an toàn.</p>
                  </div>
                  <input
                    id="forceSsl"
                    type="checkbox"
                    checked={forceSsl}
                    onChange={(e) => setForceSsl(e.target.checked)}
                    className="h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </div>

                <div className="flex gap-4 pt-2">
                  <Button type="submit" className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 py-2.5 px-4 text-xs">
                    <Save className="h-4 w-4" /> Lưu cấu hình máy chủ
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Card 4: Cấu hình SMTP Email Server */}
          {!locked && (
          <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-violet-500/10 rounded-lg text-violet-600 dark:text-violet-400">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">Cấu hình SMTP Email Server</CardTitle>
                  <CardDescription className="text-xxs text-zinc-400">Cấu hình tài khoản gửi email tự động cho hệ thống phê duyệt và thông báo nội bộ.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSmtp} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 space-y-2">
                    <Label htmlFor="smtpHost" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Máy chủ gửi thư (SMTP Host)</Label>
                    <Input
                      id="smtpHost"
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                      placeholder="Ví dụ: smtp.gmail.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="smtpPort" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Cổng SMTP (Port)</Label>
                    <Input
                      id="smtpPort"
                      value={smtpPort}
                      onChange={(e) => setSmtpPort(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                      placeholder="Ví dụ: 587 hoặc 465"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="smtpUser" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Tài khoản SMTP (Username)</Label>
                    <Input
                      id="smtpUser"
                      value={smtpUser}
                      onChange={(e) => setSmtpUser(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                      placeholder="Ví dụ: system@hdung7903.id.vn"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="smtpPass" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Mật khẩu SMTP (Password)</Label>
                    <div className="relative">
                      <Input
                        id="smtpPass"
                        type={showSmtpPass ? 'text' : 'password'}
                        value={smtpPass}
                        onChange={(e) => setSmtpPass(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSmtpPass(!showSmtpPass)}
                        className="absolute right-3 top-2 flex items-center justify-center h-8 w-8 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                      >
                        {showSmtpPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="smtpSecure" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Giao thức bảo mật</Label>
                  <Select value={smtpSecure} onValueChange={setSmtpSecure}>
                    <SelectTrigger id="smtpSecure" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xs">
                      <SelectItem value="STARTTLS">STARTTLS (Khuyên dùng cho cổng 587)</SelectItem>
                      <SelectItem value="SSL_TLS">SSL / TLS (Khuyên dùng cho cổng 465)</SelectItem>
                      <SelectItem value="NONE">Không bảo mật (Cổng 25)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-4 pt-2">
                  <Button type="submit" className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 py-2.5 px-4 text-xs">
                    <Save className="h-4 w-4" /> Lưu cấu hình gửi thư
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
          )}

        </div>
  );
}
