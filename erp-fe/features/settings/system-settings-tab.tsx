'use client';

import { useDemoLockdown } from '@/hooks/use-demo-lockdown';
import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Building2, Clock, Globe, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { settingsService } from '@/services/settings';
import { useI18n } from '@/lib/i18n';

type Configs = Record<string, string>;

const DEFAULT_WORKING_CONFIG = {
  startHour: '08:00',
  endHour: '17:00',
  lunchStart: '12:00',
  lunchEnd: '13:00',
  workdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
};

function readJson<T>(key: string): T | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch (e) {
    console.error(e);
    return null;
  }
}

/** Form values: defaults, overridden by this browser's localStorage, overridden by the server (source of truth). */
function initialValues(cfg: Configs | undefined) {
  const local = typeof window === 'undefined' ? null : localStorage;
  const server = readServerConfig();
  const v = {
    companyName: local?.getItem('erp_system_company_name') || 'hdung7903',
    sessionTimeout: local?.getItem('erp_system_session_timeout') || '30',
    allowedIp: local?.getItem('erp_system_allowed_ip') || '192.168.1.12, 172.16.8.54',
    maintenanceMode: local?.getItem('erp_system_maintenance_mode') || 'ACTIVE',
    workingConfig: (typeof window === 'undefined' ? null : readJson<typeof DEFAULT_WORKING_CONFIG>('erp_system_working_config')) ?? DEFAULT_WORKING_CONFIG,
    smtpHost: server.smtpHost || 'smtp.gmail.com',
    smtpPort: server.smtpPort || '587',
    smtpUser: server.smtpUser || 'erp-system@hdung7903.id.vn',
    smtpSecure: server.smtpSecure || 'STARTTLS',
    serverPort: server.serverPort || '8080',
    maxUpload: server.maxUpload || '50',
    forceSsl: server.forceSsl !== undefined ? server.forceSsl : true,
  };
  if (!cfg) return v;
  if (cfg.company_name) v.companyName = cfg.company_name;
  if (cfg.session_timeout) v.sessionTimeout = cfg.session_timeout;
  if (cfg.maintenance_mode) v.maintenanceMode = cfg.maintenance_mode;
  if (cfg.allowed_ip) v.allowedIp = cfg.allowed_ip;
  if (cfg.working_config) {
    try { v.workingConfig = JSON.parse(cfg.working_config); } catch { /* ignore */ }
  }
  if (cfg.smtp_host) v.smtpHost = cfg.smtp_host;
  if (cfg.smtp_port) v.smtpPort = cfg.smtp_port;
  if (cfg.smtp_user) v.smtpUser = cfg.smtp_user;
  if (cfg.smtp_secure) v.smtpSecure = cfg.smtp_secure;
  if (cfg.server_port) v.serverPort = cfg.server_port;
  if (cfg.max_upload) v.maxUpload = cfg.max_upload;
  if (cfg.force_ssl !== undefined) v.forceSsl = cfg.force_ssl === 'true';
  return v;
}

function readServerConfig(): Partial<Record<'smtpHost' | 'smtpPort' | 'smtpUser' | 'smtpSecure' | 'serverPort' | 'maxUpload', string>> & { forceSsl?: boolean } {
  if (typeof window === 'undefined') return {};
  return readJson('erp_system_server_config') ?? {};
}

export function SystemSettingsTab() {
  const { currentRole } = useAuth();
  const isAdmin = currentRole === 'ADMIN';
  // Backend configs are the source of truth for admins. The form below starts from local values
  // and is re-seeded (via `key`) once the server values arrive.
  const { data: cfg } = useQuery({
    queryKey: ['settings', 'system-configs'],
    queryFn: () => settingsService.getConfigs(),
    enabled: isAdmin,
  });
  return <SystemSettingsForm key={cfg ? 'server' : 'local'} cfg={cfg} />;
}

function SystemSettingsForm({ cfg }: { cfg: Configs | undefined }) {
  const { t } = useI18n();
  const { locked } = useDemoLockdown();
  const { currentRole } = useAuth();
  const isAdmin = currentRole === 'ADMIN';
  const queryClient = useQueryClient();
  const [init] = useState(() => initialValues(cfg));

  const [companyName, setCompanyName] = useState(init.companyName);
  const [sessionTimeout, setSessionTimeout] = useState(init.sessionTimeout);
  const [allowedIp, setAllowedIp] = useState(init.allowedIp);
  const [maintenanceMode, setMaintenanceMode] = useState(init.maintenanceMode);
  const [workingConfig, setWorkingConfig] = useState(init.workingConfig);

  const [smtpHost, setSmtpHost] = useState(init.smtpHost);
  const [smtpPort, setSmtpPort] = useState(init.smtpPort);
  const [smtpUser, setSmtpUser] = useState(init.smtpUser);
  const [smtpPass, setSmtpPass] = useState('••••••••••••');
  const [smtpSecure, setSmtpSecure] = useState(init.smtpSecure);
  const [showSmtpPass, setShowSmtpPass] = useState(false);

  const [serverPort, setServerPort] = useState(init.serverPort);
  const [maxUpload, setMaxUpload] = useState(init.maxUpload);
  const [forceSsl, setForceSsl] = useState(init.forceSsl);

  // apiFetch already toasts failures, so a rejected save just stays silent here.
  const save = useMutation({
    mutationFn: (vars: { configs: Configs; successMessage: string }) => settingsService.updateConfigs(vars.configs),
    onSuccess: (_d, vars) => {
      toast.success(vars.successMessage);
      return queryClient.invalidateQueries({ queryKey: ['settings', 'system-configs'] });
    },
  });

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error(t('settings.youAreNotAuthorized'));
      return;
    }
    localStorage.setItem('erp_system_company_name', companyName);
    localStorage.setItem('erp_system_session_timeout', sessionTimeout);
    localStorage.setItem('erp_system_maintenance_mode', maintenanceMode);
    save.mutate({
      configs: { company_name: companyName, session_timeout: sessionTimeout, maintenance_mode: maintenanceMode },
      successMessage: t('settings.operationsBusinessConfigurationUpdated'),
    });
  };

  const handleSaveWorkingHours = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error(t('settings.youAreNotAuthorized'));
      return;
    }
    localStorage.setItem('erp_system_working_config', JSON.stringify(workingConfig));
    save.mutate({
      configs: { working_config: JSON.stringify(workingConfig) },
      successMessage: t('settings.workingHoursAndWeekly'),
    });
  };

  const handleSaveNetworkSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error(t('settings.youAreNotAuthorized'));
      return;
    }
    localStorage.setItem('erp_system_allowed_ip', allowedIp);
    const serverConfig = {
      smtpHost, smtpPort, smtpUser, smtpSecure, serverPort, maxUpload, forceSsl
    };
    localStorage.setItem('erp_system_server_config', JSON.stringify(serverConfig));
    save.mutate({
      configs: { allowed_ip: allowedIp, server_port: serverPort, max_upload: maxUpload, force_ssl: String(forceSsl) },
      successMessage: t('settings.serverNetworkSecurityConfiguration'),
    });
  };

  const handleSaveSmtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error(t('settings.youAreNotAuthorized'));
      return;
    }
    const serverConfig = {
      smtpHost, smtpPort, smtpUser, smtpSecure, serverPort, maxUpload, forceSsl
    };
    localStorage.setItem('erp_system_server_config', JSON.stringify(serverConfig));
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
    save.mutate({ configs: payload, successMessage: t('settings.mailServerSmtpConfiguration') });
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
                  <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('settings.operationsBusinessConfiguration')}</CardTitle>
                  <CardDescription className="text-xxs text-zinc-400">{t('settings.setUpTheBasic')}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveGeneral} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.displayedCompanyName')}</Label>
                  <Input
                    id="companyName"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="session" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.autoSignOutTime')}</Label>
                    <Input
                      id="session"
                      type="number"
                      value={sessionTimeout}
                      onChange={(e) => setSessionTimeout(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sysStatus" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('common.availabilityStatus')}</Label>
                    <Select value={maintenanceMode} onValueChange={setMaintenanceMode}>
                      <SelectTrigger id="sysStatus" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xs">
                        <SelectItem value="ACTIVE">{t('settings.operatingNormally')}</SelectItem>
                        <SelectItem value="MAINTENANCE">{t('settings.systemMaintenance')}</SelectItem>
                        <SelectItem value="READ_ONLY">{t('settings.readOnlyMode')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex gap-4 pt-2">
                  <Button type="submit" className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 py-2.5 px-4 text-xs">
                    <Save className="h-4 w-4" /> {t('settings.saveOperations')}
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
                  <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('settings.timeWorkScheduleConfiguration')}</CardTitle>
                  <CardDescription className="text-xxs text-zinc-400">{t('settings.standardOfficeHoursAnd')}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveWorkingHours} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="startHour" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.workStartTime')}</Label>
                    <Input
                      id="startHour"
                      type="time"
                      value={workingConfig.startHour}
                      onChange={(e) => setWorkingConfig({ ...workingConfig, startHour: e.target.value })}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="endHour" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.workEndTime')}</Label>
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
                    <Label htmlFor="lunchStart" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.lunchBreakStart')}</Label>
                    <Input
                      id="lunchStart"
                      type="time"
                      value={workingConfig.lunchStart}
                      onChange={(e) => setWorkingConfig({ ...workingConfig, lunchStart: e.target.value })}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lunchEnd" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.lunchBreakEnd')}</Label>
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
                  <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.weeklyWorkingDayMatrix')}</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                    {[
                      { id: 'Mon', label: t('settings.mon') },
                      { id: 'Tue', label: t('settings.tue') },
                      { id: 'Wed', label: t('settings.wed') },
                      { id: 'Thu', label: t('settings.thu') },
                      { id: 'Fri', label: t('settings.fri') },
                      { id: 'Sat', label: t('settings.sat') },
                      { id: 'Sun', label: t('settings.sun') },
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
                    {t('settings.enableTheCompanyS')}
                  </p>
                </div>

                <div className="flex gap-4 pt-2">
                  <Button type="submit" className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 py-2.5 px-4 text-xs">
                    <Save className="h-4 w-4" /> {t('settings.saveWorkSchedule')}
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
                  <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('settings.serverNetworkSecurityConfiguration2')}</CardTitle>
                  <CardDescription className="text-xxs text-zinc-400">{t('settings.manageIpRoutingThe')}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveNetworkSecurity} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="allowedIp" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.officeNetworkIpsAllowed')}</Label>
                  <Input
                    id="allowedIp"
                    value={allowedIp}
                    onChange={(e) => setAllowedIp(e.target.value)}
                    className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 font-mono text-xs"
                    placeholder={t('settings.eG192168')}
                  />
                  <p className="text-[10px] text-zinc-400">
                    {t('settings.commaSeparatedTheseIps')}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="serverPort" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.backendPortServerPort')}</Label>
                    <Input
                      id="serverPort"
                      value={serverPort}
                      onChange={(e) => setServerPort(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 font-mono text-xs"
                      placeholder={t('settings.eG8080')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maxUpload" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.maximumUploadSizeMb')}</Label>
                    <Input
                      id="maxUpload"
                      type="number"
                      value={maxUpload}
                      onChange={(e) => setMaxUpload(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 font-mono text-xs"
                      placeholder={t('settings.eG50')}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-zinc-100 dark:border-zinc-900/60 pt-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="forceSsl" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 cursor-pointer">
                      <Lock className="h-3.5 w-3.5 text-indigo-500" />
                      {t('settings.requireSslTlsHttps')}
                    </Label>
                    <p className="text-[10px] text-zinc-400">{t('settings.automaticallyRedirectAllInsecure')}</p>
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
                    <Save className="h-4 w-4" /> {t('settings.saveServerConfiguration')}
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
                  <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('settings.smtpEmailServerConfiguration')}</CardTitle>
                  <CardDescription className="text-xxs text-zinc-400">{t('settings.configureTheAccountThat')}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSmtp} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 space-y-2">
                    <Label htmlFor="smtpHost" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.mailServerSmtpHost')}</Label>
                    <Input
                      id="smtpHost"
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                      placeholder={t('settings.eGSmtpGmail')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="smtpPort" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.smtpPort')}</Label>
                    <Input
                      id="smtpPort"
                      value={smtpPort}
                      onChange={(e) => setSmtpPort(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                      placeholder={t('settings.eG587Or')}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="smtpUser" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.smtpAccountUsername')}</Label>
                    <Input
                      id="smtpUser"
                      value={smtpUser}
                      onChange={(e) => setSmtpUser(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                      placeholder={t('settings.eGSystemHdung7903')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="smtpPass" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.smtpPassword')}</Label>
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
                  <Label htmlFor="smtpSecure" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.securityProtocol')}</Label>
                  <Select value={smtpSecure} onValueChange={setSmtpSecure}>
                    <SelectTrigger id="smtpSecure" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xs">
                      <SelectItem value="STARTTLS">{t('settings.starttlsRecommendedForPort')}</SelectItem>
                      <SelectItem value="SSL_TLS">{t('settings.sslTlsRecommendedFor')}</SelectItem>
                      <SelectItem value="NONE">{t('settings.noSecurityPort25')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-4 pt-2">
                  <Button type="submit" className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 py-2.5 px-4 text-xs">
                    <Save className="h-4 w-4" /> {t('settings.saveMailConfiguration')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
          )}

        </div>
  );
}
