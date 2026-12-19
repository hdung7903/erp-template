'use client';

import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/store';
import { apiFetch } from '@/lib/api-client';
import {
  loginThunk,
  logout as authLogout,
  switchRole as authSwitchRole,
  updateUserPresence as authUpdatePresence,
  addRole as authAddRole,
  updateRole as authUpdateRole,
  deleteRole as authDeleteRole,
  addPermission as authAddPermission,
  updatePermission as authUpdatePermission,
  deletePermission as authDeletePermission,
  updatePermissions as authUpdatePermissions,
  fetchRolesThunk,
  fetchPermissionsThunk,
  fetchMatrixThunk,
  fetchMyPermissionsThunk,
  clearRequirePasswordChange as authClearRequirePasswordChange,
  MockRoleName,
} from '@/store/auth-slice';
import { clearSessionCookie } from '@/lib/session';

export type { MockRoleName };

export function useAuth() {
  const dispatch = useAppDispatch();

  // Select states from Redux Store
  const user = useAppSelector((state) => state.auth.user);
  const currentRole = useAppSelector((state) => state.auth.currentRole);
  const loading = useAppSelector((state) => state.auth.loading);
  const presence = useAppSelector((state) => state.auth.presence);
  const roles = useAppSelector((state) => state.auth.roles);
  const permissionsList = useAppSelector((state) => state.auth.permissionsList);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const myPermissions = useAppSelector((state) => state.auth.myPermissions);
  const myPermissionsStatus = useAppSelector((state) => state.auth.myPermissionsStatus);
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const requirePasswordChange = useAppSelector((state) => state.auth.requirePasswordChange);

  // 1. Authenticate Action
  const login = useCallback(async (email: string, password?: string): Promise<boolean> => {
    // If password is not provided, use default mock password to maintain backward compatibility
    const finalPassword = password || '1234'; 
    try {
      const resultAction = await dispatch(loginThunk({ email, password: finalPassword }));
      return loginThunk.fulfilled.match(resultAction);
    } catch (_) {
      return false;
    }
  }, [dispatch]);

  const logout = useCallback(() => {
    // Revoke the refresh token server-side (best effort) before clearing local state
    apiFetch('/api/v1/auth/logout', { method: 'POST', showErrorToast: false }).catch(() => undefined);
    clearSessionCookie();
    dispatch(authLogout());
  }, [dispatch]);

  // 2. Authorization Switch Action
  const switchRole = useCallback((roleName: string) => {
    dispatch(authSwitchRole(roleName));
  }, [dispatch]);

  const updateUserPresence = useCallback((newPresence: 'online' | 'offline' | 'away' | 'busy') => {
    dispatch(authUpdatePresence(newPresence));
  }, [dispatch]);

  // 3. Check permission selector
  const hasPermission = useCallback((permissionCode: string): boolean => {
    if (!currentRole) return false;
    if (currentRole === 'ADMIN') return true;
    // Server-reported permissions win; the local role matrix is only a fallback if they could not be loaded.
    if (myPermissions) return myPermissions.includes(permissionCode);
    return permissions[currentRole]?.includes(permissionCode) || false;
  }, [currentRole, permissions, myPermissions]);

  /** False while a non-admin's permissions are still being fetched, so screens do not flash "no access". */
  const permissionsReady = !currentRole || currentRole === 'ADMIN'
    || myPermissionsStatus === 'done' || myPermissionsStatus === 'failed';

  const loadMyPermissions = useCallback(() => {
    return dispatch(fetchMyPermissionsThunk());
  }, [dispatch]);

  // 4. Custom permissions matrix update
  const updatePermissions = useCallback((newPermissions: Record<string, string[]>) => {
    dispatch(authUpdatePermissions(newPermissions));
  }, [dispatch]);

  // 5. Dynamic CRUD Actions for Roles
  const addRole = useCallback((name: string, description: string) => {
    dispatch(authAddRole({ name, description }));
  }, [dispatch]);

  const updateRole = useCallback((id: string, name: string, description: string) => {
    dispatch(authUpdateRole({ id, name, description }));
  }, [dispatch]);

  const deleteRole = useCallback((id: string) => {
    dispatch(authDeleteRole(id));
  }, [dispatch]);

  // 6. Dynamic CRUD Actions for Permissions
  const addPermission = useCallback((name: string, code: string, description: string, category: string) => {
    dispatch(authAddPermission({ name, code, description, category }));
  }, [dispatch]);

  const updatePermission = useCallback((id: string, name: string, code: string, description: string, category: string) => {
    dispatch(authUpdatePermission({ id, name, code, description, category }));
  }, [dispatch]);

  const deletePermission = useCallback((id: string) => {
    dispatch(authDeletePermission(id));
  }, [dispatch]);

  // 7. Fetch from API actions
  const fetchRoles = useCallback(() => {
    return dispatch(fetchRolesThunk());
  }, [dispatch]);

  const fetchPermissions = useCallback(() => {
    return dispatch(fetchPermissionsThunk());
  }, [dispatch]);

  const fetchMatrix = useCallback(() => {
    return dispatch(fetchMatrixThunk());
  }, [dispatch]);

  const clearRequirePasswordChange = useCallback(() => {
    dispatch(authClearRequirePasswordChange());
  }, [dispatch]);

  return {
    user,
    currentRole,
    loading,
    presence,
    roles,
    permissionsList,
    permissions,
    accessToken,
    requirePasswordChange,
    login,
    logout,
    switchRole,
    updateUserPresence,
    hasPermission,
    permissionsReady,
    myPermissionsStatus,
    loadMyPermissions,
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
    clearRequirePasswordChange,
  };
}
