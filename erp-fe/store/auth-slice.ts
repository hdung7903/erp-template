'use client';

import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { User, Role, Permission } from '@/types/user';
import { apiFetch, ApiError } from '@/lib/api-client';
import { rolePermissionService } from '@/services/role-permission';
import { toast } from 'sonner';
import { tr } from '@/lib/i18n/runtime';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export type MockRoleName = 'ADMIN' | 'HR_MANAGER' | 'PROJECT_MANAGER' | 'DEVELOPER';

interface LoginPayload {
  email: string;
  password?: string;
}

interface LoginResponseData {
  accessToken: string;
  userId: string;
  email: string;
  fullName: string;
  role: string;
  requirePasswordChange: boolean;
}

export interface AuthState {
  user: User | null;
  currentRole: string | null;
  loading: boolean;
  presence: 'online' | 'offline' | 'away' | 'busy';
  roles: Role[];
  permissionsList: Permission[];
  permissions: Record<string, string[]>;
  /** Permission codes of the signed-in user as reported by the server (source of truth for gating). */
  myPermissions: string[] | null;
  myPermissionsStatus: 'idle' | 'loading' | 'done' | 'failed';
  accessToken: string | null;
  requirePasswordChange: boolean;
  error: string | null;
}

const initialRoles: Role[] = [
  {
    id: 'r-admin',
    name: 'ADMIN',
    description: 'Ban Giám Đốc / Quản trị hệ thống',
    createdAt: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'r-hr',
    name: 'HR_MANAGER',
    description: 'Quản lý Nhân sự',
    createdAt: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'r-pm',
    name: 'PROJECT_MANAGER',
    description: 'Quản lý Dự án (PM / Scrum Master)',
    createdAt: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'r-dev',
    name: 'DEVELOPER',
    description: 'Thành viên Dự án (Developer / Tester)',
    createdAt: new Date('2026-01-01').toISOString(),
  },
];

const initialPermissions: Permission[] = [
  { id: 'p-1', name: 'Xem Dashboard hệ thống', code: 'ADMIN_DASHBOARD', description: 'Cho phép xem dashboard phân tích tổng hợp hệ thống', category: 'Quản trị hệ thống', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-2', name: 'Xem hồ sơ nhân sự', code: 'USER_VIEW', description: 'Cho phép xem chi tiết thông tin hồ sơ nhân sự', category: 'Quản trị hệ thống', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-3', name: 'Tiếp nhận nhân sự mới', code: 'USER_CREATE', description: 'Tạo tài khoản và hồ sơ nhân viên mới', category: 'Quản trị hệ thống', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-4', name: 'Chỉnh sửa hồ sơ nhân sự', code: 'USER_EDIT', description: 'Chỉnh sửa thông tin hồ sơ nhân viên', category: 'Quản trị hệ thống', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-5', name: 'Xóa/Khóa hồ sơ nhân sự', code: 'USER_DELETE', description: 'Khóa tài khoản hoặc xóa hồ sơ nhân sự', category: 'Quản trị hệ thống', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-6', name: 'Xem hợp đồng & lương tất cả', code: 'CONTRACT_VIEW', description: 'Xem chi tiết hợp đồng và lương của toàn bộ nhân viên', category: 'Nhân sự & Chấm công (HRM)', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-7', name: 'Cập nhật hợp đồng & lương', code: 'CONTRACT_EDIT', description: 'Tạo mới hoặc điều chỉnh thông tin hợp đồng lao động và lương', category: 'Nhân sự & Chấm công (HRM)', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-8', name: 'Phê duyệt đơn nghỉ phép (HR)', code: 'LEAVE_APPROVE', description: 'Duyệt hoặc bác bỏ đơn xin nghỉ phép chặng cuối', category: 'Nhân sự & Chấm công (HRM)', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-9', name: 'Duyệt phép sơ bộ (PM)', code: 'LEAVE_APPROVE_PRELIMINARY', description: 'Xem xét và duyệt sơ bộ đơn nghỉ phép của thành viên dự án', category: 'Nhân sự & Chấm công (HRM)', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-10', name: 'Tổng hợp bảng công hàng tháng', code: 'TIMEKEEPING_VIEW', description: 'Xem và xuất bảng công hàng tháng', category: 'Nhân sự & Chấm công (HRM)', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-11', name: 'Khởi tạo dự án mới', code: 'PROJECT_CREATE', description: 'Tạo dự án ERP mới và gán key dự án', category: 'Quản lý Dự án & Kanban', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-12', name: 'Phân bổ thành viên & vai trò', code: 'PROJECT_EDIT', description: 'Quản lý thành viên và gán vai trò PO, SM, Dev, QA trong dự án', category: 'Quản lý Dự án & Kanban', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-13', name: 'Lập kế hoạch & Tạo Sprint', code: 'SPRINT_CREATE', description: 'Tạo chu kỳ Sprint mới', category: 'Quản lý Dự án & Kanban', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-14', name: 'Kích hoạt / Đóng Sprint', code: 'SPRINT_START', description: 'Bắt đầu hoặc hoàn thành chu kỳ phát triển Sprint', category: 'Quản lý Dự án & Kanban', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-15', name: 'Tạo Epic / Story / Task / Bug', code: 'ISSUE_CREATE', description: 'Tạo các loại công việc mới', category: 'Quản lý Dự án & Kanban', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-16', name: 'Nhắn tin Kênh / Direct Message', code: 'CHAT_WRITE', description: 'Gửi tin nhắn trong phòng chat chung/dự án hoặc chat 1-1', category: 'Hợp tác & Tác vụ cá nhân', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-17', name: 'Tạo sự kiện / Lịch chung công ty', code: 'EVENT_CREATE', description: 'Tạo sự kiện chung hiển thị trên lịch chung của doanh nghiệp', category: 'Hợp tác & Tác vụ cá nhân', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-18', name: 'Chấm công Check-in / Check-out', code: 'TIMEKEEPING_CHECK', description: 'Thực hiện punch-in/out ghi nhận thời gian làm việc hàng ngày', category: 'Hợp tác & Tác vụ cá nhân', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-19', name: 'Xem hợp đồng cá nhân', code: 'CONTRACT_VIEW_SELF', description: 'Xem chi tiết thông tin hợp đồng lao động cá nhân', category: 'Hợp tác & Tác vụ cá nhân', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-20', name: 'Tạo đơn xin nghỉ phép', code: 'LEAVE_CREATE', description: 'Gửi đơn nghỉ phép điện tử cho người quản lý duyệt', category: 'Hợp tác & Tác vụ cá nhân', createdAt: new Date('2026-01-01').toISOString() },
];

const initialPermissionsMap: Record<string, string[]> = {
  ADMIN: [
    'ADMIN_DASHBOARD', 'USER_VIEW', 'USER_CREATE', 'USER_EDIT', 'USER_DELETE',
    'LEAVE_APPROVE', 'CONTRACT_VIEW', 'CONTRACT_EDIT', 'PROJECT_CREATE', 'PROJECT_EDIT'
  ],
  HR_MANAGER: [
    'HR_DASHBOARD', 'USER_VIEW', 'USER_CREATE', 'USER_EDIT',
    'CONTRACT_VIEW', 'CONTRACT_EDIT', 'LEAVE_APPROVE', 'TIMEKEEPING_VIEW', 'EVENT_CREATE',
    'PAYROLL_VIEW', 'PAYROLL_MANAGE'
  ],
  PROJECT_MANAGER: [
    'PM_DASHBOARD', 'PROJECT_VIEW', 'PROJECT_EDIT', 'LEAVE_APPROVE_PRELIMINARY',
    'SPRINT_CREATE', 'SPRINT_START', 'ISSUE_CREATE', 'ISSUE_EDIT', 'CHAT_WRITE'
  ],
  DEVELOPER: [
    'MEMBER_DASHBOARD', 'TIMEKEEPING_CHECK', 'CONTRACT_VIEW_SELF',
    'LEAVE_CREATE', 'ISSUE_EDIT_STATUS', 'CHAT_WRITE'
  ],
};


const initialState: AuthState = {
  user: null,
  currentRole: null,
  loading: true,
  presence: 'online',
  roles: initialRoles,
  permissionsList: initialPermissions,
  permissions: initialPermissionsMap,
  myPermissions: null,
  myPermissionsStatus: 'idle',
  accessToken: null,
  requirePasswordChange: false,
  error: null,
};

// Async thunk: the signed-in user's real permission codes (non-admins cannot read the role matrix)
export const fetchMyPermissionsThunk = createAsyncThunk(
  'auth/fetchMyPermissions',
  async (_, { rejectWithValue }) => {
    try {
      return await apiFetch<string[]>('/api/v1/auth/me/permissions', { method: 'GET', showErrorToast: false });
    } catch (error) {
      return rejectWithValue(error instanceof ApiError ? error.message : tr('auth.couldNotLoadUser'));
    }
  }
);

// Async thunk: Fetch Roles from API
export const fetchRolesThunk = createAsyncThunk(
  'auth/fetchRoles',
  async (_, { rejectWithValue }) => {
    try {
      return await rolePermissionService.getRoles();
    } catch (error) {
      const msg = error instanceof ApiError ? error.message : tr('auth.couldNotLoadThe');
      return rejectWithValue(msg);
    }
  }
);

// Async thunk: Fetch Permissions from API
export const fetchPermissionsThunk = createAsyncThunk(
  'auth/fetchPermissions',
  async (_, { rejectWithValue }) => {
    try {
      return await rolePermissionService.getPermissions();
    } catch (error) {
      const msg = error instanceof ApiError ? error.message : tr('auth.couldNotLoadThe2');
      return rejectWithValue(msg);
    }
  }
);

// Async thunk: Fetch Permission Matrix from API
export const fetchMatrixThunk = createAsyncThunk(
  'auth/fetchMatrix',
  async (_, { rejectWithValue }) => {
    try {
      return await rolePermissionService.getMatrix();
    } catch (error) {
      const msg = error instanceof ApiError ? error.message : tr('auth.couldNotLoadThe3');
      return rejectWithValue(msg);
    }
  }
);

// Async thunk for real API login
export const loginThunk = createAsyncThunk(
  'auth/login',
  async (payload: LoginPayload, { rejectWithValue }) => {
    try {
      // 1. Call Backend API
      const response = await apiFetch<LoginResponseData>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
        showErrorToast: false, // Handle error inside thunk instead
      });

      // 2. Save tokens and roles to localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem('erp_auth_token', response.accessToken);
        localStorage.setItem('erp_mock_role', response.role);
      }

      toast.success(tr('auth.signedInSuccessfully'), {
        description: tr('auth.welcomeBack', { fullName: response.fullName }),
      });

      return response;
    } catch (error) {
      const errorMessage = error instanceof ApiError ? error.message : tr('auth.signInFailedPlease');
      toast.error(tr('auth.signInFailed'), {
        description: errorMessage,
      });
      return rejectWithValue(errorMessage);
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    initializeAuth: (state) => {
      if (typeof window === 'undefined') return;

      // 1. Load Roles from LocalStorage or seed
      const savedRolesStr = localStorage.getItem('erp_available_roles');
      if (savedRolesStr) {
        try {
          state.roles = JSON.parse(savedRolesStr);
        } catch (_) {
          state.roles = initialRoles;
        }
      } else {
        localStorage.setItem('erp_available_roles', JSON.stringify(initialRoles));
      }

      // 2. Load Permissions List
      const savedPermsStr = localStorage.getItem('erp_available_permissions');
      if (savedPermsStr) {
        try {
          state.permissionsList = JSON.parse(savedPermsStr);
        } catch (_) {
          state.permissionsList = initialPermissions;
        }
      } else {
        localStorage.setItem('erp_available_permissions', JSON.stringify(initialPermissions));
      }

      // 3. Load Permissions Map (matrix)
      const savedPermsMapStr = localStorage.getItem('erp_custom_permissions');
      if (savedPermsMapStr) {
        try {
          state.permissions = JSON.parse(savedPermsMapStr);
        } catch (_) {
          state.permissions = initialPermissionsMap;
        }
      } else {
        localStorage.setItem('erp_custom_permissions', JSON.stringify(initialPermissionsMap));
      }

      // 4. Load presence
      const savedPresence = localStorage.getItem('erp_user_presence') as 'online' | 'offline' | 'away' | 'busy';
      state.presence = savedPresence || 'online';

      // 5. Load token and session
      const token = localStorage.getItem('erp_auth_token');
      const savedRole = localStorage.getItem('erp_mock_role') || 'ADMIN';

      // Restore first-time password-change flag
      state.requirePasswordChange = localStorage.getItem('erp_require_pwd_change') === 'true';

      if (token) {
        state.accessToken = token;
        state.currentRole = savedRole;

        // Restore user from session saved at login time
        const savedUserStr = localStorage.getItem('erp_user_session');
        if (savedUserStr) {
          try {
            const savedUser: User = JSON.parse(savedUserStr);
            state.user = { ...savedUser, presence: state.presence };
          } catch (_) {
            state.user = null;
          }
        } else {
          state.user = null;
        }
      } else {
        state.accessToken = null;
        state.user = null;
        state.currentRole = null;
      }
      
      state.loading = false;
    },

    logout: (state) => {
      state.myPermissions = null;
      state.myPermissionsStatus = 'idle';
      state.user = null;
      state.currentRole = null;
      state.accessToken = null;
      state.requirePasswordChange = false;
      state.error = null;

      if (typeof window !== 'undefined') {
        // Revoke the refresh token server-side and clear its HttpOnly cookie (best effort)
        const token = localStorage.getItem('erp_auth_token');
        void fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
          method: 'POST',
          credentials: 'include',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }).catch(() => {});
        localStorage.removeItem('erp_auth_token');
        localStorage.removeItem('erp_refresh_token');
        localStorage.removeItem('erp_mock_role');
        localStorage.removeItem('erp_user_session');
        localStorage.removeItem('erp_require_pwd_change');
      }
      toast.success(tr('auth.signedOutSuccessfully'));
    },

    clearRequirePasswordChange: (state) => {
      state.requirePasswordChange = false;
      if (typeof window !== 'undefined') {
        localStorage.removeItem('erp_require_pwd_change');
      }
    },

    switchRole: (state, action: PayloadAction<string>) => {
      const roleName = action.payload;
      state.currentRole = roleName;

      if (typeof window !== 'undefined') {
        localStorage.setItem('erp_mock_role', roleName);
      }

      // Keep the real user data, just update the role name
      if (state.user) {
        state.user = { ...state.user, presence: state.presence };
      }
      toast.info(tr('auth.switchedToRole', { roleName }));
    },

    updateUserPresence: (state, action: PayloadAction<'online' | 'offline' | 'away' | 'busy'>) => {
      const newPresence = action.payload;
      state.presence = newPresence;
      if (state.user) {
        state.user.presence = newPresence;
      }
      if (typeof window !== 'undefined') {
        localStorage.setItem('erp_user_presence', newPresence);
      }
    },

    updatePermissions: (state, action: PayloadAction<Record<string, string[]>>) => {
      state.permissions = action.payload;
      if (typeof window !== 'undefined') {
        localStorage.setItem('erp_custom_permissions', JSON.stringify(action.payload));
      }
    },

    // Dynamic CRUD actions for Roles & Permissions
    addRole: (state, action: PayloadAction<{ name: string; description: string }>) => {
      const { name, description } = action.payload;
      const formattedName = name.trim().toUpperCase().replace(/\s+/g, '_');
      if (!formattedName) return;
      if (state.roles.some(r => r.name === formattedName)) return;

      const newRole: Role = {
        id: `r-${Math.random().toString(36).substr(2, 9)}`,
        name: formattedName,
        description: description.trim(),
        createdAt: new Date().toISOString(),
      };

      state.roles.push(newRole);
      state.permissions[formattedName] = ['CHAT_WRITE', 'CONTRACT_VIEW_SELF', 'LEAVE_CREATE', 'TIMEKEEPING_CHECK'];

      if (typeof window !== 'undefined') {
        localStorage.setItem('erp_available_roles', JSON.stringify(state.roles));
        localStorage.setItem('erp_custom_permissions', JSON.stringify(state.permissions));
      }
      toast.success(tr('auth.roleAdded', { formattedName }));
    },

    updateRole: (state, action: PayloadAction<{ id: string; name: string; description: string }>) => {
      const { id, name, description } = action.payload;
      const formattedName = name.trim().toUpperCase().replace(/\s+/g, '_');
      if (!formattedName) return;

      const roleIndex = state.roles.findIndex(r => r.id === id);
      if (roleIndex === -1) return;

      const oldName = state.roles[roleIndex].name;
      state.roles[roleIndex] = {
        ...state.roles[roleIndex],
        name: formattedName,
        description: description.trim(),
      };

      if (oldName !== formattedName) {
        state.permissions[formattedName] = state.permissions[oldName] || [];
        delete state.permissions[oldName];

        if (state.currentRole === oldName) {
          state.currentRole = formattedName;
          if (typeof window !== 'undefined') {
            localStorage.setItem('erp_mock_role', formattedName);
          }
        }
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('erp_available_roles', JSON.stringify(state.roles));
        localStorage.setItem('erp_custom_permissions', JSON.stringify(state.permissions));
      }
      toast.success(tr('auth.roleUpdated', { formattedName }));
    },

    deleteRole: (state, action: PayloadAction<string>) => {
      const id = action.payload;
      const roleToDelete = state.roles.find(r => r.id === id);
      if (!roleToDelete) return;
      if (['ADMIN', 'HR_MANAGER', 'PROJECT_MANAGER', 'DEVELOPER'].includes(roleToDelete.name)) {
        toast.error(tr('auth.cannotDeleteADefault'));
        return;
      }

      state.roles = state.roles.filter(r => r.id !== id);
      const name = roleToDelete.name;
      delete state.permissions[name];

      if (state.currentRole === name) {
        state.currentRole = 'ADMIN';
        if (typeof window !== 'undefined') {
          localStorage.setItem('erp_mock_role', 'ADMIN');
        }
        // Keep the existing real user, just reset currentRole
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('erp_available_roles', JSON.stringify(state.roles));
        localStorage.setItem('erp_custom_permissions', JSON.stringify(state.permissions));
      }
      toast.success(tr('auth.roleDeleted', { name }));
    },

    addPermission: (state, action: PayloadAction<{ name: string; code: string; description: string; category: string }>) => {
      const { name, code, description, category } = action.payload;
      const formattedCode = code.trim().toUpperCase().replace(/\s+/g, '_');
      if (!formattedCode) return;
      if (state.permissionsList.some(p => p.code === formattedCode)) return;

      const newPermission: Permission = {
        id: `p-${Math.random().toString(36).substr(2, 9)}`,
        name: name.trim(),
        code: formattedCode,
        description: description.trim(),
        category: category.trim() || tr('common.system'),
        createdAt: new Date().toISOString(),
      };

      state.permissionsList.push(newPermission);

      if (typeof window !== 'undefined') {
        localStorage.setItem('erp_available_permissions', JSON.stringify(state.permissionsList));
      }
      toast.success(tr('auth.permissionAdded', { formattedCode }));
    },

    updatePermission: (state, action: PayloadAction<{ id: string; name: string; code: string; description: string; category: string }>) => {
      const { id, name, code, description, category } = action.payload;
      const formattedCode = code.trim().toUpperCase().replace(/\s+/g, '_');
      if (!formattedCode) return;

      const permIndex = state.permissionsList.findIndex(p => p.id === id);
      if (permIndex === -1) return;

      const oldCode = state.permissionsList[permIndex].code;
      state.permissionsList[permIndex] = {
        ...state.permissionsList[permIndex],
        name: name.trim(),
        code: formattedCode,
        description: description.trim(),
        category: category.trim() || tr('common.system'),
      };

      if (oldCode !== formattedCode) {
        Object.keys(state.permissions).forEach(roleKey => {
          state.permissions[roleKey] = state.permissions[roleKey].map(c => 
            c === oldCode ? formattedCode : c
          );
        });
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('erp_available_permissions', JSON.stringify(state.permissionsList));
        localStorage.setItem('erp_custom_permissions', JSON.stringify(state.permissions));
      }
      toast.success(tr('auth.permissionUpdated', { formattedCode }));
    },

    deletePermission: (state, action: PayloadAction<string>) => {
      const id = action.payload;
      const permToDelete = state.permissionsList.find(p => p.id === id);
      if (!permToDelete) return;

      state.permissionsList = state.permissionsList.filter(p => p.id !== id);
      const code = permToDelete.code;

      Object.keys(state.permissions).forEach(roleKey => {
        state.permissions[roleKey] = state.permissions[roleKey].filter(c => c !== code);
      });

      if (typeof window !== 'undefined') {
        localStorage.setItem('erp_available_permissions', JSON.stringify(state.permissionsList));
        localStorage.setItem('erp_custom_permissions', JSON.stringify(state.permissions));
      }
      toast.success(tr('auth.permissionDeleted', { code }));
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        const response = action.payload;
        state.accessToken = response.accessToken;
        state.currentRole = response.role;
        state.myPermissions = null;
        state.myPermissionsStatus = 'idle';
        state.requirePasswordChange = response.requirePasswordChange;
        
        // Build user from login response
        const customRole = state.roles.find(r => r.name === response.role);
        
        // Dynamic user structure
        state.user = {
          id: response.userId,
          email: response.email,
          fullName: response.fullName,
          roleId: customRole ? customRole.id : `r-${response.role.toLowerCase()}`,
          status: 'ACTIVE',
          presence: state.presence,
          joinDate: '2025-01-01',
          createdAt: new Date().toISOString(),
          role: customRole || {
            id: `r-${response.role.toLowerCase()}`,
            name: response.role,
            createdAt: new Date().toISOString()
          },
          department: { id: 'd-gen', name: 'Phòng ban Chung', code: 'GEN', createdAt: '' },
          level: { id: 'l-gen', name: tr('demo.hr.employees'), code: 'STAFF', createdAt: '' }
        };

        // Persist real user to localStorage so initializeAuth can restore it on reload
        if (typeof window !== 'undefined') {
          localStorage.setItem('erp_user_session', JSON.stringify(state.user));
          localStorage.setItem('erp_require_pwd_change', String(response.requirePasswordChange));
        }

        state.loading = false;
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchMyPermissionsThunk.pending, (state) => {
        state.myPermissionsStatus = 'loading';
      })
      .addCase(fetchMyPermissionsThunk.fulfilled, (state, action) => {
        state.myPermissions = action.payload;
        state.myPermissionsStatus = 'done';
      })
      .addCase(fetchMyPermissionsThunk.rejected, (state) => {
        state.myPermissionsStatus = 'failed';
      })
      // fetchRolesThunk
      .addCase(fetchRolesThunk.fulfilled, (state, action) => {
        state.roles = action.payload;
      })
      // fetchPermissionsThunk
      .addCase(fetchPermissionsThunk.fulfilled, (state, action) => {
        state.permissionsList = action.payload;
      })
      // fetchMatrixThunk
      .addCase(fetchMatrixThunk.fulfilled, (state, action) => {
        state.permissions = action.payload;
        if (typeof window !== 'undefined') {
          localStorage.setItem('erp_custom_permissions', JSON.stringify(action.payload));
        }
      });
  },
});

export const {
  initializeAuth,
  logout,
  switchRole,
  updateUserPresence,
  updatePermissions,
  addRole,
  updateRole,
  deleteRole,
  addPermission,
  updatePermission,
  deletePermission,
  clearRequirePasswordChange,
} = authSlice.actions;

export default authSlice.reducer;
