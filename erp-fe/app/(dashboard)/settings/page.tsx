'use client';

import { getErrorMessage } from '@/lib/errors';
import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { 
  Settings, 
  Shield, 
  User, 
  Bell, 
  Save, 
  RefreshCw, 
  Server, 
  Plus, 
  Trash2, 
  Edit3, 
  KeyRound, 
  Grid,
  ShieldAlert,
  Building2,
  Clock,
  Globe,
  Mail,
  Lock,
  Eye,
  EyeOff
} from 'lucide-react';
import { toast } from 'sonner';
import { Role, Permission } from '@/types/user';
import { rolePermissionService } from '@/services/role-permission';
import { settingsService } from '@/services/settings';

export default function SettingsPage() {
  const { 
    currentRole, 
    roles,
    permissionsList,
    permissions, 
    updatePermissions,
    addRole,
    updateRole,
    deleteRole,
    addPermission,
    updatePermission,
    deletePermission,
    fetchRoles,
    fetchPermissions,
    fetchMatrix,
  } = useAuth();
  
  const isAdmin = currentRole === 'ADMIN';

  const [activeTab, setActiveTab] = useState<'PERSONAL' | 'SYSTEM' | 'ROLES'>(
    isAdmin ? 'SYSTEM' : 'PERSONAL'
  );

  // Sub-tabs under ROLES
  const [roleSubTab, setRoleSubTab] = useState<'MATRIX' | 'ROLES_LIST' | 'PERMISSIONS_LIST'>('MATRIX');

  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  
  // Local state for the permission matrix edits
  const [localPermissions, setLocalPermissions] = useState<Record<string, string[]>>({});

  // API Loading states
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // PERSONAL SETTINGS STATE
  const [language, setLanguage] = useState('vi');
  const [notifyLeave, setNotifyLeave] = useState(true);
  const [notifyMeeting, setNotifyMeeting] = useState(true);
  const [notifyChat, setNotifyChat] = useState(false);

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
    setMounted(true);
    // Parse query params to set active tab
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab === 'roles' && isAdmin) {
        setActiveTab('ROLES');
      } else if (tab === 'system' && isAdmin) {
        setActiveTab('SYSTEM');
      } else if (tab === 'personal') {
        setActiveTab('PERSONAL');
      }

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
          if (config.smtpPass) setSmtpPass(config.smtpPass);
          if (config.smtpSecure) setSmtpSecure(config.smtpSecure);
          if (config.serverPort) setServerPort(config.serverPort);
          if (config.maxUpload) setMaxUpload(config.maxUpload);
          if (config.forceSsl !== undefined) setForceSsl(config.forceSsl);
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, [isAdmin]);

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

  useAsyncEffect(() => {
    if (permissions) {
      setLocalPermissions(permissions);
    }
  }, [permissions]);

  // Load roles, permissions, matrix from API when ROLES tab opens
  useAsyncEffect(() => {
    if (activeTab === 'ROLES' && isAdmin) {
      setIsLoadingRoles(true);
      Promise.all([
        fetchRoles(),
        fetchPermissions(),
        fetchMatrix(),
      ]).finally(() => setIsLoadingRoles(false));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Handle toggling permission in matrix
  const handleTogglePermission = (roleName: string, code: string) => {
    setLocalPermissions((prev) => {
      const currentList = prev[roleName] || [];
      const newList = currentList.includes(code)
        ? currentList.filter((c) => c !== code)
        : [...currentList, code];
      return {
        ...prev,
        [roleName]: newList,
      };
    });
  };

  const handleSavePermissions = async () => {
    setIsSubmitting(true);
    try {
      await rolePermissionService.updateMatrix(localPermissions);
      updatePermissions(localPermissions);
      toast.success('Cập nhật ma trận phân quyền thành công! Tất cả phân hệ đã được áp dụng tức thì.');
    } catch (error) {
      toast.error(getErrorMessage(error) || 'Không thể lưu ma trận phân quyền.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Group permissions for matrix view
  const groupPermissions = (list: Permission[]) => {
    const groups: Record<string, Permission[]> = {};
    list.forEach(perm => {
      const cat = perm.category || 'Hệ thống';
      if (!groups[cat]) {
        groups[cat] = [];
      }
      groups[cat].push(perm);
    });
    return Object.keys(groups).map(category => ({
      category,
      items: groups[category]
    }));
  };

  const groupedPermissions = groupPermissions(permissionsList);

  // Confirm Dialog States
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'ROLE' | 'PERMISSION';
    id: string;
    nameOrCode: string;
  } | null>(null);

  // ==========================================
  // MODAL STATES & LOGIC FOR ROLE CRUD
  // ==========================================
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [roleForm, setRoleForm] = useState({ name: '', description: '' });

  const handleOpenAddRole = () => {
    setEditingRole(null);
    setRoleForm({ name: '', description: '' });
    setIsRoleModalOpen(true);
  };

  const handleOpenEditRole = (role: Role) => {
    setEditingRole(role);
    setRoleForm({ name: role.name, description: role.description || '' });
    setIsRoleModalOpen(true);
  };

  const handleSaveRoleForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleForm.name.trim()) {
      toast.error('Vui lòng nhập tên vai trò.');
      return;
    }

    const uppercaseName = roleForm.name.trim().toUpperCase().replace(/\s+/g, '_');
    setIsSubmitting(true);
    try {
      if (editingRole) {
        await rolePermissionService.updateRole(editingRole.id, { name: uppercaseName, description: roleForm.description });
        updateRole(editingRole.id, uppercaseName, roleForm.description);
        toast.success(`Cập nhật vai trò "${uppercaseName}" thành công.`);
      } else {
        const created = await rolePermissionService.createRole({ name: uppercaseName, description: roleForm.description });
        addRole(uppercaseName, roleForm.description);
        // Sync the server-generated ID back
        await fetchRoles();
        toast.success(`Tạo vai trò "${created.name}" thành công.`);
      }
      setIsRoleModalOpen(false);
      // Reload from server to get consistent data
      await fetchRoles();
    } catch (error) {
      toast.error(getErrorMessage(error) || 'Không thể lưu vai trò.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const triggerDeleteRole = (id: string, name: string) => {
    if (['ADMIN', 'HR_MANAGER', 'PROJECT_MANAGER', 'DEVELOPER'].includes(name)) {
      toast.error('Không thể xóa các vai trò cốt lõi của hệ thống.');
      return;
    }
    setConfirmAction({ type: 'ROLE', id, nameOrCode: name });
    setConfirmOpen(true);
  };

  // ==========================================
  // MODAL STATES & LOGIC FOR PERMISSION CRUD
  // ==========================================
  const [isPermModalOpen, setIsPermModalOpen] = useState(false);
  const [editingPerm, setEditingPerm] = useState<Permission | null>(null);
  const [permForm, setPermForm] = useState({ name: '', code: '', category: '', description: '' });

  const handleOpenAddPerm = () => {
    setEditingPerm(null);
    setPermForm({ name: '', code: '', category: 'Quản trị hệ thống', description: '' });
    setIsPermModalOpen(true);
  };

  const handleOpenEditPerm = (perm: Permission) => {
    setEditingPerm(perm);
    setPermForm({ 
      name: perm.name, 
      code: perm.code, 
      category: perm.category || 'Quản trị hệ thống', 
      description: perm.description || '' 
    });
    setIsPermModalOpen(true);
  };

  const handleSavePermForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permForm.name.trim() || !permForm.code.trim()) {
      toast.error('Vui lòng điền đầy đủ Tên và Mã quyền hạn.');
      return;
    }

    const uppercaseCode = permForm.code.trim().toUpperCase().replace(/\s+/g, '_');
    setIsSubmitting(true);
    try {
      if (editingPerm) {
        await rolePermissionService.updatePermission(editingPerm.id, {
          name: permForm.name,
          code: uppercaseCode,
          category: permForm.category,
          description: permForm.description,
        });
        updatePermission(editingPerm.id, permForm.name, uppercaseCode, permForm.description, permForm.category);
        toast.success(`Cập nhật quyền "${uppercaseCode}" thành công.`);
      } else {
        await rolePermissionService.createPermission({
          name: permForm.name,
          code: uppercaseCode,
          category: permForm.category,
          description: permForm.description,
        });
        addPermission(permForm.name, uppercaseCode, permForm.description, permForm.category);
        toast.success(`Tạo quyền "${uppercaseCode}" thành công.`);
      }
      setIsPermModalOpen(false);
      await fetchPermissions();
    } catch (error) {
      toast.error(getErrorMessage(error) || 'Không thể lưu quyền hạn.');
    } finally {
      setIsSubmitting(false);
    }
  };
  const triggerDeletePerm = (id: string, code: string) => {
    setConfirmAction({ type: 'PERMISSION', id, nameOrCode: code });
    setConfirmOpen(true);
  };

  const executeDeleteAction = async () => {
    if (!confirmAction) return;
    const { type, id, nameOrCode } = confirmAction;
    setIsSubmitting(true);
    try {
      if (type === 'ROLE') {
        await rolePermissionService.deleteRole(id);
        deleteRole(id);
        toast.success(`Đã xóa vai trò "${nameOrCode}".`);
        await fetchRoles();
      } else {
        await rolePermissionService.deletePermission(id);
        deletePermission(id);
        toast.success(`Đã xóa quyền "${nameOrCode}".`);
        await fetchPermissions();
        // Also refresh matrix to reflect removed permission
        await fetchMatrix();
      }
    } catch (error) {
      toast.error(getErrorMessage(error) || 'Lỗi thao tác xóa.');
    } finally {
      setIsSubmitting(false);
      setConfirmOpen(false);
      setConfirmAction(null);
    }
  };


  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Lưu cấu hình cá nhân thành công.');
  };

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
      smtpHost, smtpPort, smtpUser, smtpPass, smtpSecure, serverPort, maxUpload, forceSsl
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
      smtpHost, smtpPort, smtpUser, smtpPass, smtpSecure, serverPort, maxUpload, forceSsl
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
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Thiết lập</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Tùy biến trải nghiệm cá nhân của bạn hoặc cấu hình các tham số vận hành, vai trò của hệ thống doanh nghiệp.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-zinc-100 dark:border-zinc-800/80 pb-0.5 animate-in fade-in duration-200">
        {isAdmin && (
          <button
            onClick={() => setActiveTab('SYSTEM')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'SYSTEM'
                ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
                : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
            }`}
          >
            <Server className="h-4 w-4" /> Thiết lập hệ thống
          </button>
        )}
        {isAdmin && (
          <button
            onClick={() => setActiveTab('ROLES')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'ROLES'
                ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
                : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
            }`}
          >
            <Shield className="h-4 w-4" /> Vai trò & Phân quyền
          </button>
        )}
        <button
          onClick={() => setActiveTab('PERSONAL')}
          className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
            activeTab === 'PERSONAL'
              ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
              : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
          }`}
        >
          <User className="h-4 w-4" /> Tùy chọn cá nhân
        </button>
      </div>

      {activeTab === 'SYSTEM' && isAdmin && (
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

        </div>
      )}

      {/* Tab: ROLES & PERMISSIONS */}
      {activeTab === 'ROLES' && isAdmin && (
        <div className="space-y-6 animate-in fade-in duration-300">
          
          {/* Sub-tabs Selection with modern styling */}
          <div className="flex border-b border-zinc-100 dark:border-zinc-800/80 gap-6 pb-0 px-2">
            <button
              onClick={() => setRoleSubTab('MATRIX')}
              className={`pb-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                roleSubTab === 'MATRIX'
                  ? 'border-indigo-500 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-extrabold'
                  : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
              }`}
            >
              <Grid className="h-3.5 w-3.5" /> Ma trận Phân quyền
            </button>
            <button
              onClick={() => setRoleSubTab('ROLES_LIST')}
              className={`pb-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                roleSubTab === 'ROLES_LIST'
                  ? 'border-indigo-500 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-extrabold'
                  : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
              }`}
            >
              <Shield className="h-3.5 w-3.5" /> Quản lý Vai trò ({roles.length})
            </button>
            <button
              onClick={() => setRoleSubTab('PERMISSIONS_LIST')}
              className={`pb-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                roleSubTab === 'PERMISSIONS_LIST'
                  ? 'border-indigo-500 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-extrabold'
                  : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" /> Quản lý Quyền ({permissionsList.length})
            </button>
          </div>

          {/* SubTab 1: PERMISSION MATRIX */}
          {roleSubTab === 'MATRIX' && (
            <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center gap-2">
                    <Grid className="h-5 w-5 text-indigo-500" />
                    <div>
                      <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">Ma trận Phân quyền Vai trò</CardTitle>
                      <CardDescription className="text-xxs text-zinc-400">
                        Bật hoặc tắt quyền truy cập của các vị trí nhân sự trong công ty. Phản hồi tác vụ ngay lập tức.
                      </CardDescription>
                    </div>
                  </div>
                  <Button
                    onClick={handleSavePermissions}
                    disabled={isSubmitting || isLoadingRoles}
                    className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-2 py-4 px-6 text-xs shrink-0 disabled:opacity-50"
                  >
                    {isSubmitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {isSubmitting ? 'Đang lưu...' : 'Lưu cấu hình Phân quyền'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="overflow-x-auto p-0 pb-4">
                {isLoadingRoles ? (
                  <div className="flex items-center justify-center py-16 gap-3">
                    <RefreshCw className="h-5 w-5 animate-spin text-indigo-500" />
                    <span className="text-xs text-zinc-400 font-medium">Đang tải dữ liệu từ máy chủ...</span>
                  </div>
                ) : (
                <table className="w-full min-w-[800px] border-collapse text-left text-xs leading-normal">
                  <thead>
                    <tr className="border-b border-zinc-200/60 dark:border-zinc-800 font-bold text-zinc-500 dark:text-zinc-400">
                      <th className="py-3.5 px-6 min-w-[250px]">Chức năng & Quyền hạn</th>
                      {roles.map(role => (
                        <th key={role.id} className="py-3.5 px-4 text-center select-none">
                          {role.name === 'ADMIN' ? '🛡️ ADMIN' :
                           role.name === 'HR_MANAGER' ? '💼 HR' :
                           role.name === 'PROJECT_MANAGER' ? '📋 PM' :
                           role.name === 'DEVELOPER' ? '💻 MEMBER' :
                           `👤 ${role.name}`}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
                    {groupedPermissions.map((group) => (
                      <React.Fragment key={group.category}>
                        {/* Category Header Row */}
                        <tr className="bg-zinc-50/50 dark:bg-zinc-900/25">
                          <td colSpan={roles.length + 1} className="py-2.5 px-6 font-bold text-[10px] uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
                            {group.category}
                          </td>
                        </tr>
                        {/* Category Permission Rows */}
                        {group.items.map((perm) => (
                          <tr key={perm.code} className="hover:bg-zinc-50/20 dark:hover:bg-zinc-900/10 transition-colors duration-150">
                            <td className="py-3 px-6">
                              <div className="font-semibold text-zinc-900 dark:text-zinc-100">{perm.name}</div>
                              {perm.description && (
                                <div className="text-[10px] text-zinc-400/80 mt-0.5">{perm.description}</div>
                              )}
                              <div className="text-[9px] text-zinc-400 font-mono mt-1 inline-block bg-zinc-100 dark:bg-zinc-900 px-1.5 py-0.5 rounded-md">{perm.code}</div>
                            </td>
                            {/* Role Columns */}
                            {roles.map(role => {
                              const isAdminRole = role.name === 'ADMIN';
                              const isChecked = isAdminRole || (localPermissions[role.name]?.includes(perm.code) || false);
                              return (
                                <td key={role.id} className="py-3 px-4 text-center">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    disabled={isAdminRole}
                                    onChange={() => handleTogglePermission(role.name, perm.code)}
                                    className={`h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer ${
                                      isAdminRole ? 'cursor-not-allowed opacity-50' : ''
                                    }`}
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </React.Fragment>
                    ))}
                  </tbody>
                 </table>
                 )}
              </CardContent>
            </Card>
          )}

          {/* SubTab 2: ROLES LIST (CRUD Roles) */}
          {roleSubTab === 'ROLES_LIST' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Danh sách Vai trò Hệ thống</h3>
                  <p className="text-xxs text-zinc-400">Định nghĩa các vị trí chức vụ, làm nền tảng để phân phối ma trận quyền hạn.</p>
                </div>
                <Button 
                  onClick={handleOpenAddRole}
                  className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 py-2.5 px-4 text-xs shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" /> Tạo vai trò mới
                </Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {roles.map((role) => {
                  const isCoreRole = ['ADMIN', 'HR_MANAGER', 'PROJECT_MANAGER', 'DEVELOPER'].includes(role.name);
                  const activePermCount = permissions[role.name]?.length || 0;
                  
                  return (
                    <Card key={role.id} className="dark:border-zinc-800 dark:bg-zinc-950/40 relative overflow-hidden group hover:shadow-md transition-all duration-200">
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-zinc-950 dark:text-zinc-50 font-mono tracking-wide">{role.name}</span>
                              {isCoreRole ? (
                                <Badge className="bg-zinc-100 dark:bg-zinc-900 border-none text-xxs font-medium text-zinc-500 scale-95 p-0.5 px-1.5">Hệ thống</Badge>
                              ) : (
                                <Badge className="bg-indigo-50 dark:bg-indigo-950/40 border-none text-xxs font-medium text-indigo-500 scale-95 p-0.5 px-1.5">Tùy biến</Badge>
                              )}
                            </div>
                            <CardDescription className="text-xxs min-h-[32px] line-clamp-2 mt-1">
                              {role.description || "Không có mô tả chi tiết."}
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-2 pb-4">
                        <div className="flex items-center justify-between text-xxs border-t border-zinc-100 dark:border-zinc-900 pt-3">
                          <div className="text-zinc-400">
                            Số quyền hạn: <strong className="text-indigo-500 dark:text-indigo-400">{role.name === 'ADMIN' ? 'Tất cả' : activePermCount}</strong>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => handleOpenEditRole(role)}
                              className="h-7 w-7 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-md"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            {!isCoreRole && (
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => triggerDeleteRole(role.id, role.name)}
                                className="h-7 w-7 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-md"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* SubTab 3: PERMISSIONS LIST (CRUD Permissions) */}
          {roleSubTab === 'PERMISSIONS_LIST' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Danh sách Quyền hạn (Permissions)</h3>
                  <p className="text-xxs text-zinc-400">Định nghĩa chi tiết các quyền thực thi trong các phân hệ phần mềm ERP.</p>
                </div>
                <Button 
                  onClick={handleOpenAddPerm}
                  className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 py-2.5 px-4 text-xs shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" /> Tạo quyền mới
                </Button>
              </div>

              {/* Dynamic Grouped List Table */}
              <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full min-w-[700px] text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200/60 dark:border-zinc-800 font-bold text-zinc-500 dark:text-zinc-400 bg-zinc-50/30 dark:bg-zinc-900/10">
                        <th className="py-3 px-6">Tên Quyền</th>
                        <th className="py-3 px-4">Mã Code</th>
                        <th className="py-3 px-4">Phân Hệ</th>
                        <th className="py-3 px-4">Mô Tả</th>
                        <th className="py-3 px-4 text-right">Tác Vụ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900/60">
                      {permissionsList.map((perm) => (
                        <tr key={perm.id} className="hover:bg-zinc-50/20 dark:hover:bg-zinc-900/10 transition-colors">
                          <td className="py-3 px-6 font-semibold text-zinc-900 dark:text-zinc-100">
                            {perm.name}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-mono text-[10px] bg-zinc-100 dark:bg-zinc-900 px-1.5 py-0.5 rounded text-indigo-500 dark:text-indigo-400">
                              {perm.code}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <Badge className="bg-indigo-50 dark:bg-indigo-950/40 border-none text-[10px] text-indigo-500 py-0.5 px-2">
                              {perm.category || 'Hệ thống'}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-zinc-400 max-w-[250px] truncate">
                            {perm.description || 'Chưa cập nhật mô tả.'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex gap-2 justify-end">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => handleOpenEditPerm(perm)}
                                className="h-7 w-7 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-md"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => triggerDeletePerm(perm.id, perm.code)}
                                className="h-7 w-7 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-md"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ==========================================
              MODAL: ADD/EDIT ROLE DIALOG
             ========================================== */}
          <Dialog open={isRoleModalOpen} onOpenChange={setIsRoleModalOpen}>
            <DialogContent className="max-w-md dark:bg-zinc-950 dark:border-zinc-800 rounded-2xl p-6">
              <form onSubmit={handleSaveRoleForm}>
                <DialogHeader className="mb-4">
                  <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                    {editingRole ? 'Chỉnh sửa vai trò' : 'Khởi tạo vai trò mới'}
                  </DialogTitle>
                  <DialogDescription className="text-xxs text-zinc-400">
                    {editingRole ? 'Điều chỉnh chi tiết thông tin và thuộc tính vai trò.' : 'Thiết lập vai trò mới. Mã vai trò sẽ tự động chuyển sang chữ hoa viết liền.'}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                  <div className="space-y-2">
                    <Label htmlFor="roleName" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Tên vai trò (Mã Code)</Label>
                    <Input
                      id="roleName"
                      placeholder="Ví dụ: TECHNICAL_LEADER"
                      value={roleForm.name}
                      disabled={isSubmitting || (editingRole !== null && ['ADMIN', 'HR_MANAGER', 'PROJECT_MANAGER', 'DEVELOPER'].includes(editingRole.name))}
                      onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono uppercase"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="roleDesc" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Mô tả vai trò</Label>
                    <Textarea
                      id="roleDesc"
                      placeholder="Mô tả quyền hạn chức năng của vai trò trong hệ thống..."
                      value={roleForm.description}
                      disabled={isSubmitting}
                      onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs min-h-[80px]"
                    />
                  </div>
                </div>

                <DialogFooter className="mt-6 flex justify-end gap-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    disabled={isSubmitting}
                    onClick={() => setIsRoleModalOpen(false)}
                    className="rounded-xl px-4 py-2 text-xs"
                  >
                    Hủy bỏ
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-600 px-4 py-2 text-xs font-semibold gap-1.5"
                  >
                    {isSubmitting && <RefreshCw className="h-3 w-3 animate-spin" />}
                    {isSubmitting ? 'Đang lưu...' : 'Lưu cấu hình'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* ==========================================
              MODAL: ADD/EDIT PERMISSION DIALOG
             ========================================== */}
          <Dialog open={isPermModalOpen} onOpenChange={setIsPermModalOpen}>
            <DialogContent className="max-w-md dark:bg-zinc-950 dark:border-zinc-800 rounded-2xl p-6">
              <form onSubmit={handleSavePermForm}>
                <DialogHeader className="mb-4">
                  <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                    {editingPerm ? 'Chỉnh sửa quyền hạn' : 'Định nghĩa quyền hạn mới'}
                  </DialogTitle>
                  <DialogDescription className="text-xxs text-zinc-400">
                    Định nghĩa chi tiết quyền hạn để đưa vào ma trận cấu hình nghiệp vụ ERP.
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="permName" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Tên Quyền Hạn</Label>
                      <Input
                        id="permName"
                        placeholder="Ví dụ: Xem hợp đồng"
                        value={permForm.name}
                        disabled={isSubmitting}
                        onChange={(e) => setPermForm({ ...permForm, name: e.target.value })}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="permCode" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Mã Quyền (Code)</Label>
                      <Input
                        id="permCode"
                        placeholder="Ví dụ: CONTRACT_VIEW"
                        value={permForm.code}
                        disabled={isSubmitting}
                        onChange={(e) => setPermForm({ ...permForm, code: e.target.value })}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono uppercase"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="permCat" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Phân hệ (Category)</Label>
                    <Select 
                      value={permForm.category} 
                      onValueChange={(val) => setPermForm({ ...permForm, category: val })}
                    >
                      <SelectTrigger id="permCat" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xs">
                        <SelectItem value="Quản trị hệ thống">Quản trị hệ thống</SelectItem>
                        <SelectItem value="Nhân sự & Chấm công (HRM)">Nhân sự & Chấm công (HRM)</SelectItem>
                        <SelectItem value="Quản lý Dự án & Kanban">Quản lý Dự án & Kanban</SelectItem>
                        <SelectItem value="Hợp tác & Tác vụ cá nhân">Hợp tác & Tác vụ cá nhân</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="permDesc" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Mô tả quyền hạn</Label>
                    <Textarea
                      id="permDesc"
                      placeholder="Mô tả mục đích và phạm vi ảnh hưởng của quyền hạn này..."
                      value={permForm.description}
                      disabled={isSubmitting}
                      onChange={(e) => setPermForm({ ...permForm, description: e.target.value })}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs min-h-[60px]"
                    />
                  </div>
                </div>

                <DialogFooter className="mt-6 flex justify-end gap-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    disabled={isSubmitting}
                    onClick={() => setIsPermModalOpen(false)}
                    className="rounded-xl px-4 py-2 text-xs"
                  >
                    Hủy bỏ
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-600 px-4 py-2 text-xs font-semibold gap-1.5"
                  >
                    {isSubmitting && <RefreshCw className="h-3 w-3 animate-spin" />}
                    {isSubmitting ? 'Đang lưu...' : 'Lưu cấu hình'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

        </div>
      )}

      {/* Tab: PERSONAL SETTINGS */}
      {activeTab === 'PERSONAL' && (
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
      )}

      {/* Confirm Dialog Alert (Thay thế confirm bằng Radix UI Dialog tuyệt đẹp) */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-[400px] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md p-6 shadow-xl animate-in fade-in zoom-in-95 duration-200">
          <DialogHeader className="space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <DialogTitle className="text-center text-base font-bold text-zinc-900 dark:text-zinc-50">
              {confirmAction?.type === 'ROLE' ? 'Xác nhận xóa vai trò' : 'Xác nhận xóa quyền hạn'}
            </DialogTitle>
            <DialogDescription className="text-center text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              {confirmAction?.type === 'ROLE' ? (
                <>
                  Bạn có chắc chắn muốn xóa vai trò <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">{confirmAction?.nameOrCode}</strong>? Hành động này sẽ thu hồi toàn bộ phân quyền của vai trò này lập tức.
                </>
              ) : (
                <>
                  Bạn có chắc chắn muốn xóa quyền hạn <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">{confirmAction?.nameOrCode}</strong>? Quyền này sẽ bị loại bỏ khỏi ma trận phân quyền của tất cả vai trò.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="flex gap-3 justify-center mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setConfirmOpen(false);
                setConfirmAction(null);
              }}
              className="rounded-xl flex-1 text-xs font-semibold h-10 border-zinc-200 dark:border-zinc-800"
            >
              Hủy bỏ
            </Button>
            <Button
              type="button"
              onClick={executeDeleteAction}
              className="rounded-xl flex-1 text-xs font-bold h-10 text-white bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600"
            >
              Xác nhận xóa
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
