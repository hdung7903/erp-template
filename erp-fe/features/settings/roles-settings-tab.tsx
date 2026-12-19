'use client';

import { getErrorMessage } from '@/lib/errors';
import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Shield, Save, RefreshCw, Plus, Trash2, Edit3, KeyRound, Grid, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Role, Permission } from '@/types/user';
import { rolePermissionService } from '@/services/role-permission';

export function RolesSettingsTab() {
  const {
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

  // Sub-tabs under ROLES
  const [roleSubTab, setRoleSubTab] = useState<'MATRIX' | 'ROLES_LIST' | 'PERMISSIONS_LIST'>('MATRIX');
  // Local state for the permission matrix edits
  const [localPermissions, setLocalPermissions] = useState<Record<string, string[]>>({});
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useAsyncEffect(() => {
    if (permissions) {
      setLocalPermissions(permissions);
    }
  }, [permissions]);

  // Load roles, permissions, matrix from API when the tab mounts
  useAsyncEffect(() => {
    setIsLoadingRoles(true);
    Promise.all([fetchRoles(), fetchPermissions(), fetchMatrix()]).finally(() => setIsLoadingRoles(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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


  return (
    <>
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
    </>
  );
}
