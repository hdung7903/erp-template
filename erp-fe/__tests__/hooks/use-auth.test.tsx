import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { Provider } from 'react-redux';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() } }));
const apiFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api-client', () => ({ apiFetch, ApiError: class extends Error {} }));
vi.mock('@/lib/session', () => ({ clearSessionCookie: vi.fn(), setSessionCookie: vi.fn() }));
vi.mock('@/services/role-permission', () => ({ rolePermissionService: { getRoles: vi.fn(), getPermissions: vi.fn(), getMatrix: vi.fn() } }));

import { store } from '@/store';
import { initializeAuth, switchRole, fetchMyPermissionsThunk } from '@/store/auth-slice';
import { useAuth } from '@/hooks/use-auth';

const wrapper = ({ children }: { children: React.ReactNode }) => <Provider store={store}>{children}</Provider>;

beforeEach(() => {
  localStorage.clear();
  apiFetch.mockReset();
  apiFetch.mockResolvedValue(undefined);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response()));
  store.dispatch(initializeAuth());
  store.dispatch({ type: 'auth/logout' });
});

describe('useAuth.hasPermission', () => {
  it('is false without a role, always true for ADMIN', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.hasPermission('ANY')).toBe(false);
    act(() => { store.dispatch(switchRole('ADMIN')); });
    expect(result.current.hasPermission('ANY')).toBe(true);
    expect(result.current.permissionsReady).toBe(true);
  });

  it('falls back to the local matrix, then prefers server-reported permissions', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    act(() => { store.dispatch(switchRole('DEVELOPER')); });
    expect(result.current.permissionsReady).toBe(false);
    expect(result.current.hasPermission('LEAVE_CREATE')).toBe(true);
    expect(result.current.hasPermission('USER_DELETE')).toBe(false);
    apiFetch.mockResolvedValue(['USER_DELETE']);
    await act(async () => { await store.dispatch(fetchMyPermissionsThunk()); });
    expect(result.current.hasPermission('USER_DELETE')).toBe(true);
    expect(result.current.hasPermission('LEAVE_CREATE')).toBe(false);
    expect(result.current.permissionsReady).toBe(true);
  });
});

describe('useAuth actions', () => {
  it('login returns true on success and false on failure', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    apiFetch.mockResolvedValueOnce({ accessToken: 'a', userId: 'u', email: 'e', fullName: 'F', role: 'DEVELOPER', requirePasswordChange: false });
    let ok = false;
    await act(async () => { ok = await result.current.login('e', 'p'); });
    expect(ok).toBe(true);
    expect(result.current.currentRole).toBe('DEVELOPER');
    apiFetch.mockRejectedValueOnce(new Error('no'));
    await act(async () => { ok = await result.current.login('e'); });
    expect(ok).toBe(false);
    expect(apiFetch.mock.calls[1][1].body).toContain('1234'); // default password
  });

  it('logout, presence and role/permission CRUD dispatch into the store', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    act(() => {
      result.current.addRole('abc', 'd');
      result.current.addPermission('n', 'c1', 'd', 'cat');
      result.current.updateUserPresence('busy');
      result.current.updatePermissions({ ADMIN: ['X'] });
    });
    expect(result.current.roles.some((r) => r.name === 'ABC')).toBe(true);
    expect(result.current.permissionsList.some((p) => p.code === 'C1')).toBe(true);
    expect(result.current.presence).toBe('busy');
    const id = result.current.roles.find((r) => r.name === 'ABC')!.id;
    const pid = result.current.permissionsList.find((p) => p.code === 'C1')!.id;
    act(() => {
      result.current.updateRole(id, 'abd', 'd');
      result.current.updatePermission(pid, 'n', 'c2', 'd', 'cat');
    });
    expect(result.current.roles.some((r) => r.name === 'ABD')).toBe(true);
    act(() => {
      result.current.deleteRole(id);
      result.current.deletePermission(pid);
      result.current.switchRole('HR_MANAGER');
      result.current.clearRequirePasswordChange();
      result.current.logout();
    });
    expect(result.current.currentRole).toBeNull();
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/logout', expect.objectContaining({ method: 'POST' }));
  });
});
