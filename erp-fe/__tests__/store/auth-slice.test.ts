import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn(), info: vi.fn() }));
vi.mock('sonner', () => ({ toast }));
const apiFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api-client', () => ({
  apiFetch,
  ApiError: class ApiError extends Error {
    constructor(m: string, public status?: number) { super(m); }
  },
}));
const rps = vi.hoisted(() => ({ getRoles: vi.fn(), getPermissions: vi.fn(), getMatrix: vi.fn() }));
vi.mock('@/services/role-permission', () => ({ rolePermissionService: rps }));

import { configureStore } from '@reduxjs/toolkit';
import reducer, * as slice from '@/store/auth-slice';
import { ApiError } from '@/lib/api-client';

const make = () => configureStore({ reducer: { auth: reducer }, middleware: (g) => g({ serializableCheck: false }) });

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response()));
});
afterEach(() => vi.unstubAllGlobals());

describe('initializeAuth', () => {
  it('seeds defaults into localStorage on first run and ends loading', () => {
    const s = make();
    s.dispatch(slice.initializeAuth());
    const a = s.getState().auth;
    expect(a.loading).toBe(false);
    expect(a.accessToken).toBeNull();
    expect(localStorage.getItem('erp_available_roles')).toBeTruthy();
    expect(localStorage.getItem('erp_custom_permissions')).toBeTruthy();
  });

  it('restores token, role, user and presence', () => {
    localStorage.setItem('erp_auth_token', 'T');
    localStorage.setItem('erp_mock_role', 'DEVELOPER');
    localStorage.setItem('erp_user_presence', 'busy');
    localStorage.setItem('erp_require_pwd_change', 'true');
    localStorage.setItem('erp_user_session', JSON.stringify({ id: 'u', email: 'e@x' }));
    const s = make();
    s.dispatch(slice.initializeAuth());
    const a = s.getState().auth;
    expect(a).toMatchObject({ accessToken: 'T', currentRole: 'DEVELOPER', presence: 'busy', requirePasswordChange: true });
    expect(a.user).toMatchObject({ id: 'u', presence: 'busy' });
  });

  it('survives corrupt JSON and falls back to defaults', () => {
    localStorage.setItem('erp_available_roles', '{bad');
    localStorage.setItem('erp_available_permissions', '{bad');
    localStorage.setItem('erp_custom_permissions', '{bad');
    localStorage.setItem('erp_auth_token', 'T');
    localStorage.setItem('erp_user_session', '{bad');
    const s = make();
    s.dispatch(slice.initializeAuth());
    const a = s.getState().auth;
    expect(a.roles.length).toBe(4);
    expect(a.permissions.ADMIN).toBeDefined();
    expect(a.user).toBeNull();
    expect(a.currentRole).toBe('ADMIN');
  });
});

describe('loginThunk', () => {
  const resp = { accessToken: 'AT', userId: 'u1', email: 'a@x.io', fullName: 'A B', role: 'PROJECT_MANAGER', requirePasswordChange: true };

  it('stores session and builds the user on success', async () => {
    apiFetch.mockResolvedValue(resp);
    const s = make();
    const r = await s.dispatch(slice.loginThunk({ email: 'a@x.io', password: 'p' }));
    expect(slice.loginThunk.fulfilled.match(r)).toBe(true);
    const a = s.getState().auth;
    expect(a).toMatchObject({ accessToken: 'AT', currentRole: 'PROJECT_MANAGER', requirePasswordChange: true, loading: false });
    expect(a.user?.role?.name).toBe('PROJECT_MANAGER');
    expect(a.user?.roleId).toBe('r-pm');
    expect(localStorage.getItem('erp_auth_token')).toBe('AT');
    expect(localStorage.getItem('erp_require_pwd_change')).toBe('true');
    expect(toast.success).toHaveBeenCalled();
  });

  it('synthesises a role id for unknown roles', async () => {
    apiFetch.mockResolvedValue({ ...resp, role: 'CUSTOM' });
    const s = make();
    await s.dispatch(slice.loginThunk({ email: 'a' }));
    expect(s.getState().auth.user?.roleId).toBe('r-custom');
  });

  it('records the ApiError message on failure', async () => {
    apiFetch.mockRejectedValue(new ApiError('Bad creds', 401));
    const s = make();
    const r = await s.dispatch(slice.loginThunk({ email: 'a', password: 'x' }));
    expect(slice.loginThunk.rejected.match(r)).toBe(true);
    expect(s.getState().auth).toMatchObject({ error: 'Bad creds', loading: false, accessToken: null });
    expect(toast.error).toHaveBeenCalled();
  });

  it('uses a generic message for non-API errors and sets loading while pending', async () => {
    apiFetch.mockRejectedValue(new Error('x'));
    const s = make();
    const p = s.dispatch(slice.loginThunk({ email: 'a' }));
    expect(s.getState().auth.loading).toBe(true);
    await p;
    expect(s.getState().auth.error).toBeTruthy();
  });
});

describe('permission/role thunks', () => {
  it('fetchMyPermissions tracks status and codes', async () => {
    apiFetch.mockResolvedValue(['A', 'B']);
    const s = make();
    const p = s.dispatch(slice.fetchMyPermissionsThunk());
    expect(s.getState().auth.myPermissionsStatus).toBe('loading');
    await p;
    expect(s.getState().auth).toMatchObject({ myPermissions: ['A', 'B'], myPermissionsStatus: 'done' });
  });

  it('fetchMyPermissions failure marks failed', async () => {
    apiFetch.mockRejectedValue(new ApiError('no', 500));
    const s = make();
    await s.dispatch(slice.fetchMyPermissionsThunk());
    expect(s.getState().auth.myPermissionsStatus).toBe('failed');
    expect(s.getState().auth.myPermissions).toBeNull();
  });

  it('roles / permissions / matrix thunks populate state; matrix persists', async () => {
    rps.getRoles.mockResolvedValue([{ id: 'r', name: 'X' }]);
    rps.getPermissions.mockResolvedValue([{ id: 'p', code: 'C' }]);
    rps.getMatrix.mockResolvedValue({ X: ['C'] });
    const s = make();
    await s.dispatch(slice.fetchRolesThunk());
    await s.dispatch(slice.fetchPermissionsThunk());
    await s.dispatch(slice.fetchMatrixThunk());
    const a = s.getState().auth;
    expect(a.roles).toEqual([{ id: 'r', name: 'X' }]);
    expect(a.permissionsList).toEqual([{ id: 'p', code: 'C' }]);
    expect(a.permissions).toEqual({ X: ['C'] });
    expect(JSON.parse(localStorage.getItem('erp_custom_permissions')!)).toEqual({ X: ['C'] });
  });

  it('rejects with a message when role services fail', async () => {
    rps.getRoles.mockRejectedValue(new ApiError('r', 500));
    rps.getPermissions.mockRejectedValue(new Error('p'));
    rps.getMatrix.mockRejectedValue(new Error('m'));
    const s = make();
    expect(slice.fetchRolesThunk.rejected.match(await s.dispatch(slice.fetchRolesThunk()))).toBe(true);
    expect(slice.fetchPermissionsThunk.rejected.match(await s.dispatch(slice.fetchPermissionsThunk()))).toBe(true);
    expect(slice.fetchMatrixThunk.rejected.match(await s.dispatch(slice.fetchMatrixThunk()))).toBe(true);
  });
});

describe('session reducers', () => {
  it('logout clears state + storage and calls the logout endpoint', async () => {
    apiFetch.mockResolvedValue({ accessToken: 'AT', userId: 'u', email: 'e', fullName: 'F', role: 'ADMIN', requirePasswordChange: false });
    const s = make();
    await s.dispatch(slice.loginThunk({ email: 'e' }));
    s.dispatch(slice.logout());
    expect(s.getState().auth).toMatchObject({ user: null, accessToken: null, currentRole: null, myPermissions: null });
    expect(localStorage.getItem('erp_auth_token')).toBeNull();
    expect(localStorage.getItem('erp_user_session')).toBeNull();
    expect(vi.mocked(fetch).mock.calls[0][0]).toMatch(/auth\/logout$/);
  });

  it('switchRole, presence, clearRequirePasswordChange', () => {
    const s = make();
    s.dispatch(slice.switchRole('HR_MANAGER'));
    expect(s.getState().auth.currentRole).toBe('HR_MANAGER');
    expect(localStorage.getItem('erp_mock_role')).toBe('HR_MANAGER');
    s.dispatch(slice.updateUserPresence('away'));
    expect(s.getState().auth.presence).toBe('away');
    localStorage.setItem('erp_require_pwd_change', 'true');
    s.dispatch(slice.clearRequirePasswordChange());
    expect(localStorage.getItem('erp_require_pwd_change')).toBeNull();
  });

  it('updatePermissions replaces and persists the matrix', () => {
    const s = make();
    s.dispatch(slice.updatePermissions({ ADMIN: ['Z'] }));
    expect(s.getState().auth.permissions).toEqual({ ADMIN: ['Z'] });
    expect(localStorage.getItem('erp_custom_permissions')).toBe('{"ADMIN":["Z"]}');
  });
});

describe('role CRUD', () => {
  it('addRole normalises the name, seeds permissions and rejects duplicates / blanks', () => {
    const s = make();
    s.dispatch(slice.addRole({ name: ' qa lead ', description: ' d ' }));
    const a = s.getState().auth;
    const role = a.roles.find((r) => r.name === 'QA_LEAD')!;
    expect(role.description).toBe('d');
    expect(a.permissions.QA_LEAD).toContain('CHAT_WRITE');
    s.dispatch(slice.addRole({ name: 'qa lead', description: '' }));
    s.dispatch(slice.addRole({ name: '   ', description: '' }));
    expect(s.getState().auth.roles.filter((r) => r.name === 'QA_LEAD')).toHaveLength(1);
    expect(s.getState().auth.roles).toHaveLength(5);
  });

  it('updateRole renames, moves the permission set and follows the current role', () => {
    const s = make();
    s.dispatch(slice.addRole({ name: 'tmp', description: '' }));
    const id = s.getState().auth.roles.find((r) => r.name === 'TMP')!.id;
    s.dispatch(slice.switchRole('TMP'));
    s.dispatch(slice.updateRole({ id, name: 'renamed', description: 'x' }));
    const a = s.getState().auth;
    expect(a.permissions.RENAMED).toBeDefined();
    expect(a.permissions.TMP).toBeUndefined();
    expect(a.currentRole).toBe('RENAMED');
    s.dispatch(slice.updateRole({ id: 'nope', name: 'q', description: '' }));
    s.dispatch(slice.updateRole({ id, name: ' ', description: '' }));
    expect(s.getState().auth.roles.some((r) => r.name === 'RENAMED')).toBe(true);
  });

  it('deleteRole protects built-in roles and resets current role when deleting the active one', () => {
    const s = make();
    s.dispatch(slice.deleteRole('r-admin'));
    expect(toast.error).toHaveBeenCalled();
    expect(s.getState().auth.roles).toHaveLength(4);
    s.dispatch(slice.addRole({ name: 'tmp', description: '' }));
    const id = s.getState().auth.roles.find((r) => r.name === 'TMP')!.id;
    s.dispatch(slice.switchRole('TMP'));
    s.dispatch(slice.deleteRole(id));
    expect(s.getState().auth.currentRole).toBe('ADMIN');
    expect(s.getState().auth.permissions.TMP).toBeUndefined();
    s.dispatch(slice.deleteRole('missing'));
  });
});

describe('permission CRUD', () => {
  const payload = { name: ' N ', code: ' my code ', description: ' d ', category: '  ' };

  it('addPermission normalises the code, defaults the category and skips duplicates', () => {
    const s = make();
    s.dispatch(slice.addPermission(payload));
    s.dispatch(slice.addPermission(payload));
    s.dispatch(slice.addPermission({ ...payload, code: ' ' }));
    const list = s.getState().auth.permissionsList.filter((p) => p.code === 'MY_CODE');
    expect(list).toHaveLength(1);
    expect(list[0].category).toBeTruthy();
    expect(list[0].name).toBe('N');
  });

  it('updatePermission renames the code across every role; deletePermission strips it', () => {
    const s = make();
    const id = s.getState().auth.permissionsList.find((p) => p.code === 'USER_VIEW')!.id;
    s.dispatch(slice.updatePermission({ id, name: 'n', code: 'user_look', description: '', category: 'c' }));
    let a = s.getState().auth;
    expect(a.permissions.ADMIN).toContain('USER_LOOK');
    expect(a.permissions.ADMIN).not.toContain('USER_VIEW');
    s.dispatch(slice.deletePermission(id));
    a = s.getState().auth;
    expect(a.permissionsList.find((p) => p.id === id)).toBeUndefined();
    expect(a.permissions.ADMIN).not.toContain('USER_LOOK');
    s.dispatch(slice.updatePermission({ id: 'missing', name: '', code: 'x', description: '', category: '' }));
    s.dispatch(slice.deletePermission('missing'));
  });
});
