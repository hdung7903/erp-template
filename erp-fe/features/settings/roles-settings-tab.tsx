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
import { useI18n } from '@/lib/i18n';

export function RolesSettingsTab() {
  const { t } = useI18n();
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
      toast.success(t('settings.permissionMatrixUpdatedSuccessfully'));
    } catch (error) {
      toast.error(getErrorMessage(error) || t('settings.couldNotSaveThe'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Group permissions for matrix view
  const groupPermissions = (list: Permission[]) => {
    const groups: Record<string, Permission[]> = {};
    list.forEach(perm => {
      const cat = perm.category || t('common.system');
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
      toast.error(t('settings.pleaseEnterTheRole'));
      return;
    }

    const uppercaseName = roleForm.name.trim().toUpperCase().replace(/\s+/g, '_');
    setIsSubmitting(true);
    try {
      if (editingRole) {
        await rolePermissionService.updateRole(editingRole.id, { name: uppercaseName, description: roleForm.description });
        updateRole(editingRole.id, uppercaseName, roleForm.description);
        toast.success(t('settings.roleUpdatedSuccessfully', { uppercaseName }));
      } else {
        const created = await rolePermissionService.createRole({ name: uppercaseName, description: roleForm.description });
        addRole(uppercaseName, roleForm.description);
        // Sync the server-generated ID back
        await fetchRoles();
        toast.success(t('settings.roleCreatedSuccessfully', { name: created.name }));
      }
      setIsRoleModalOpen(false);
      // Reload from server to get consistent data
      await fetchRoles();
    } catch (error) {
      toast.error(getErrorMessage(error) || t('settings.couldNotSaveThe2'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const triggerDeleteRole = (id: string, name: string) => {
    if (['ADMIN', 'HR_MANAGER', 'PROJECT_MANAGER', 'DEVELOPER'].includes(name)) {
      toast.error(t('settings.coreSystemRolesCannot'));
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
    setPermForm({ name: '', code: '', category: t('nav.group.admin'), description: '' });
    setIsPermModalOpen(true);
  };

  const handleOpenEditPerm = (perm: Permission) => {
    setEditingPerm(perm);
    setPermForm({ 
      name: perm.name, 
      code: perm.code, 
      category: perm.category || t('nav.group.admin'), 
      description: perm.description || '' 
    });
    setIsPermModalOpen(true);
  };

  const handleSavePermForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permForm.name.trim() || !permForm.code.trim()) {
      toast.error(t('settings.pleaseFillInThe'));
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
        toast.success(t('settings.permissionUpdatedSuccessfully', { uppercaseCode }));
      } else {
        await rolePermissionService.createPermission({
          name: permForm.name,
          code: uppercaseCode,
          category: permForm.category,
          description: permForm.description,
        });
        addPermission(permForm.name, uppercaseCode, permForm.description, permForm.category);
        toast.success(t('settings.permissionCreatedSuccessfully', { uppercaseCode }));
      }
      setIsPermModalOpen(false);
      await fetchPermissions();
    } catch (error) {
      toast.error(getErrorMessage(error) || t('settings.couldNotSaveThe3'));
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
        toast.success(t('settings.roleDeleted', { nameOrCode }));
        await fetchRoles();
      } else {
        await rolePermissionService.deletePermission(id);
        deletePermission(id);
        toast.success(t('settings.permissionDeleted', { nameOrCode }));
        await fetchPermissions();
        // Also refresh matrix to reflect removed permission
        await fetchMatrix();
      }
    } catch (error) {
      toast.error(getErrorMessage(error) || t('settings.deleteError'));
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
              <Grid className="h-3.5 w-3.5" /> {t('settings.permissionMatrix')}
            </button>
            <button
              onClick={() => setRoleSubTab('ROLES_LIST')}
              className={`pb-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                roleSubTab === 'ROLES_LIST'
                  ? 'border-indigo-500 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-extrabold'
                  : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
              }`}
            >
              <Shield className="h-3.5 w-3.5" /> {t('settings.manageRoles', { n: roles.length })}
            </button>
            <button
              onClick={() => setRoleSubTab('PERMISSIONS_LIST')}
              className={`pb-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                roleSubTab === 'PERMISSIONS_LIST'
                  ? 'border-indigo-500 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-extrabold'
                  : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" /> {t('settings.managePermissions', { n: permissionsList.length })}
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
                      <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('settings.rolePermissionMatrix')}</CardTitle>
                      <CardDescription className="text-xxs text-zinc-400">
                        {t('settings.enableOrDisableAccess')}
                      </CardDescription>
                    </div>
                  </div>
                  <Button
                    onClick={handleSavePermissions}
                    disabled={isSubmitting || isLoadingRoles}
                    className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-2 py-4 px-6 text-xs shrink-0 disabled:opacity-50"
                  >
                    {isSubmitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {isSubmitting ? t('common.saving') : t('settings.savePermissionConfiguration')}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="overflow-x-auto p-0 pb-4">
                {isLoadingRoles ? (
                  <div className="flex items-center justify-center py-16 gap-3">
                    <RefreshCw className="h-5 w-5 animate-spin text-indigo-500" />
                    <span className="text-xs text-zinc-400 font-medium">{t('settings.loadingDataFromThe')}</span>
                  </div>
                ) : (
                <table className="w-full min-w-[800px] border-collapse text-left text-xs leading-normal">
                  <thead>
                    <tr className="border-b border-zinc-200/60 dark:border-zinc-800 font-bold text-zinc-500 dark:text-zinc-400">
                      <th className="py-3.5 px-6 min-w-[250px]">{t('settings.featuresPermissions')}</th>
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
                  <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">{t('settings.systemRoleList')}</h3>
                  <p className="text-xxs text-zinc-400">{t('settings.defineJobPositionsAs')}</p>
                </div>
                <Button 
                  onClick={handleOpenAddRole}
                  className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 py-2.5 px-4 text-xs shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" /> {t('settings.createNewRole')}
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
                                <Badge className="bg-zinc-100 dark:bg-zinc-900 border-none text-xxs font-medium text-zinc-500 scale-95 p-0.5 px-1.5">{t('common.system')}</Badge>
                              ) : (
                                <Badge className="bg-indigo-50 dark:bg-indigo-950/40 border-none text-xxs font-medium text-indigo-500 scale-95 p-0.5 px-1.5">{t('settings.custom')}</Badge>
                              )}
                            </div>
                            <CardDescription className="text-xxs min-h-[32px] line-clamp-2 mt-1">
                              {role.description || t('common.noDetailedDescription')}
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-2 pb-4">
                        <div className="flex items-center justify-between text-xxs border-t border-zinc-100 dark:border-zinc-900 pt-3">
                          <div className="text-zinc-400">
                            {t('settings.permissions')} <strong className="text-indigo-500 dark:text-indigo-400">{role.name === 'ADMIN' ? t('common.all') : activePermCount}</strong>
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
                  <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">{t('settings.permissionList')}</h3>
                  <p className="text-xxs text-zinc-400">{t('settings.defineInDetailThe')}</p>
                </div>
                <Button 
                  onClick={handleOpenAddPerm}
                  className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 py-2.5 px-4 text-xs shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" /> {t('settings.createNewPermission')}
                </Button>
              </div>

              {/* Dynamic Grouped List Table */}
              <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full min-w-[700px] text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200/60 dark:border-zinc-800 font-bold text-zinc-500 dark:text-zinc-400 bg-zinc-50/30 dark:bg-zinc-900/10">
                        <th className="py-3 px-6">{t('settings.permissionName')}</th>
                        <th className="py-3 px-4">{t('settings.code')}</th>
                        <th className="py-3 px-4">{t('settings.module')}</th>
                        <th className="py-3 px-4">{t('settings.description')}</th>
                        <th className="py-3 px-4 text-right">{t('settings.actions')}</th>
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
                              {perm.category || t('common.system')}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-zinc-400 max-w-[250px] truncate">
                            {perm.description || t('settings.noDescriptionYet')}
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
                    {editingRole ? t('settings.editRole') : t('settings.createNewRole2')}
                  </DialogTitle>
                  <DialogDescription className="text-xxs text-zinc-400">
                    {editingRole ? t('settings.adjustTheRoleS') : t('settings.setUpANew')}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                  <div className="space-y-2">
                    <Label htmlFor="roleName" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.roleNameCode')}</Label>
                    <Input
                      id="roleName"
                      placeholder={t('settings.eGTechnicalLeader')}
                      value={roleForm.name}
                      disabled={isSubmitting || (editingRole !== null && ['ADMIN', 'HR_MANAGER', 'PROJECT_MANAGER', 'DEVELOPER'].includes(editingRole.name))}
                      onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono uppercase"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="roleDesc" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.roleDescription')}</Label>
                    <Textarea
                      id="roleDesc"
                      placeholder={t('settings.describeTheFunctionalPermissions')}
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
                    {t('common.cancel2')}
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-600 px-4 py-2 text-xs font-semibold gap-1.5"
                  >
                    {isSubmitting && <RefreshCw className="h-3 w-3 animate-spin" />}
                    {isSubmitting ? t('common.saving') : t('settings.saveConfiguration')}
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
                    {editingPerm ? t('settings.editPermission') : t('settings.defineNewPermission')}
                  </DialogTitle>
                  <DialogDescription className="text-xxs text-zinc-400">
                    {t('settings.defineThePermissionIn')}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="permName" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.permissionName2')}</Label>
                      <Input
                        id="permName"
                        placeholder={t('settings.eGViewContracts')}
                        value={permForm.name}
                        disabled={isSubmitting}
                        onChange={(e) => setPermForm({ ...permForm, name: e.target.value })}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="permCode" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.permissionCode')}</Label>
                      <Input
                        id="permCode"
                        placeholder={t('settings.eGContractView')}
                        value={permForm.code}
                        disabled={isSubmitting}
                        onChange={(e) => setPermForm({ ...permForm, code: e.target.value })}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono uppercase"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="permCat" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.moduleCategory')}</Label>
                    <Select 
                      value={permForm.category} 
                      onValueChange={(val) => setPermForm({ ...permForm, category: val })}
                    >
                      <SelectTrigger id="permCat" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xs">
                        <SelectItem value={t('nav.group.admin')}>{t('nav.group.admin')}</SelectItem>
                        <SelectItem value={t('settings.hrTimekeepingHrm')}>{t('settings.hrTimekeepingHrm')}</SelectItem>
                        <SelectItem value={t('settings.projectManagementKanban')}>{t('settings.projectManagementKanban')}</SelectItem>
                        <SelectItem value={t('settings.collaborationPersonalTasks')}>{t('settings.collaborationPersonalTasks')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="permDesc" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('settings.permissionDescription')}</Label>
                    <Textarea
                      id="permDesc"
                      placeholder={t('settings.describeThePurposeAnd')}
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
                    {t('common.cancel2')}
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-600 px-4 py-2 text-xs font-semibold gap-1.5"
                  >
                    {isSubmitting && <RefreshCw className="h-3 w-3 animate-spin" />}
                    {isSubmitting ? t('common.saving') : t('settings.saveConfiguration')}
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
              {confirmAction?.type === 'ROLE' ? t('settings.confirmRoleDeletion') : t('settings.confirmPermissionDeletion')}
            </DialogTitle>
            <DialogDescription className="text-center text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              {confirmAction?.type === 'ROLE' ? (
                <>
                  {t('settings.areYouSureYou')} <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">{confirmAction?.nameOrCode}</strong>{t('settings.thisActionWillImmediately')}
                </>
              ) : (
                <>
                  {t('settings.areYouSureYou2')} <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">{confirmAction?.nameOrCode}</strong>{t('settings.thisPermissionWillBe')}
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
              {t('common.cancel2')}
            </Button>
            <Button
              type="button"
              onClick={executeDeleteAction}
              className="rounded-xl flex-1 text-xs font-bold h-10 text-white bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600"
            >
              {t('settings.confirmDeletion')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
