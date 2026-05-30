'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role, Permission } from '@/types/user';

export type MockRoleName = 'ADMIN' | 'HR_MANAGER' | 'PROJECT_MANAGER' | 'DEVELOPER';

interface AuthContextType {
  user: User | null;
  currentRole: string | null;
  loading: boolean;
  login: (email: string) => Promise<boolean>;
  logout: () => void;
  switchRole: (roleName: string) => void;
  hasPermission: (permissionCode: string) => boolean;
  
  presence: 'online' | 'offline' | 'away' | 'busy';
  updateUserPresence: (presence: 'online' | 'offline' | 'away' | 'busy') => void;

  // Dynamic lists
  roles: Role[];
  permissionsList: Permission[];
  permissions: Record<string, string[]>;
  
  // CRUD Actions
  addRole: (name: string, description: string) => void;
  updateRole: (id: string, name: string, description: string) => void;
  deleteRole: (id: string) => void;
  addPermission: (name: string, code: string, description: string, category: string) => void;
  updatePermission: (id: string, name: string, code: string, description: string, category: string) => void;
  deletePermission: (id: string) => void;
  updatePermissions: (newPermissions: Record<string, string[]>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// INITIAL SEED DATA FOR USER ROLES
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

// INITIAL SEED DATA FOR PERMISSIONS
const initialPermissions: Permission[] = [
  // Quản trị hệ thống
  { id: 'p-1', name: 'Xem Dashboard hệ thống', code: 'ADMIN_DASHBOARD', description: 'Cho phép xem dashboard phân tích tổng hợp hệ thống', category: 'Quản trị hệ thống', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-2', name: 'Xem hồ sơ nhân sự', code: 'USER_VIEW', description: 'Cho phép xem chi tiết thông tin hồ sơ nhân sự', category: 'Quản trị hệ thống', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-3', name: 'Tiếp nhận nhân sự mới', code: 'USER_CREATE', description: 'Tạo tài khoản và hồ sơ nhân viên mới', category: 'Quản trị hệ thống', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-4', name: 'Chỉnh sửa hồ sơ nhân sự', code: 'USER_EDIT', description: 'Chỉnh sửa thông tin hồ sơ nhân viên', category: 'Quản trị hệ thống', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-5', name: 'Xóa/Khóa hồ sơ nhân sự', code: 'USER_DELETE', description: 'Khóa tài khoản hoặc xóa hồ sơ nhân sự', category: 'Quản trị hệ thống', createdAt: new Date('2026-01-01').toISOString() },
  
  // Nhân sự & Chấm công (HRM)
  { id: 'p-6', name: 'Xem hợp đồng & lương tất cả', code: 'CONTRACT_VIEW', description: 'Xem chi tiết hợp đồng và lương của toàn bộ nhân viên', category: 'Nhân sự & Chấm công (HRM)', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-7', name: 'Cập nhật hợp đồng & lương', code: 'CONTRACT_EDIT', description: 'Tạo mới hoặc điều chỉnh thông tin hợp đồng lao động và lương', category: 'Nhân sự & Chấm công (HRM)', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-8', name: 'Phê duyệt đơn nghỉ phép (HR)', code: 'LEAVE_APPROVE', description: 'Duyệt hoặc bác bỏ đơn xin nghỉ phép chặng cuối', category: 'Nhân sự & Chấm công (HRM)', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-9', name: 'Duyệt phép sơ bộ (PM)', code: 'LEAVE_APPROVE_PRELIMINARY', description: 'Xem xét và duyệt sơ bộ đơn nghỉ phép của thành viên dự án', category: 'Nhân sự & Chấm công (HRM)', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-10', name: 'Tổng hợp bảng công hàng tháng', code: 'TIMEKEEPING_VIEW', description: 'Xem và xuất bảng công hàng tháng', category: 'Nhân sự & Chấm công (HRM)', createdAt: new Date('2026-01-01').toISOString() },
  
  // Quản lý Dự án & Kanban
  { id: 'p-11', name: 'Khởi tạo dự án mới', code: 'PROJECT_CREATE', description: 'Tạo dự án ERP mới và gán key dự án', category: 'Quản lý Dự án & Kanban', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-12', name: 'Phân bổ thành viên & vai trò', code: 'PROJECT_EDIT', description: 'Quản lý thành viên và gán vai trò PO, SM, Dev, QA trong dự án', category: 'Quản lý Dự án & Kanban', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-13', name: 'Lập kế hoạch & Tạo Sprint', code: 'SPRINT_CREATE', description: 'Tạo chu kỳ Sprint mới', category: 'Quản lý Dự án & Kanban', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-14', name: 'Kích hoạt / Đóng Sprint', code: 'SPRINT_START', description: 'Bắt đầu hoặc hoàn thành chu kỳ phát triển Sprint', category: 'Quản lý Dự án & Kanban', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-15', name: 'Tạo Epic / Story / Task / Bug', code: 'ISSUE_CREATE', description: 'Tạo các loại công việc mới', category: 'Quản lý Dự án & Kanban', createdAt: new Date('2026-01-01').toISOString() },

  // Hợp tác & Tác vụ cá nhân
  { id: 'p-16', name: 'Nhắn tin Kênh / Direct Message', code: 'CHAT_WRITE', description: 'Gửi tin nhắn trong phòng chat chung/dự án hoặc chat 1-1', category: 'Hợp tác & Tác vụ cá nhân', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-17', name: 'Tạo sự kiện / Lịch chung công ty', code: 'EVENT_CREATE', description: 'Tạo sự kiện chung hiển thị trên lịch chung của doanh nghiệp', category: 'Hợp tác & Tác vụ cá nhân', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-18', name: 'Chấm công Check-in / Check-out', code: 'TIMEKEEPING_CHECK', description: 'Thực hiện punch-in/out ghi nhận thời gian làm việc hàng ngày', category: 'Hợp tác & Tác vụ cá nhân', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-19', name: 'Xem hợp đồng cá nhân', code: 'CONTRACT_VIEW_SELF', description: 'Xem chi tiết thông tin hợp đồng lao động cá nhân', category: 'Hợp tác & Tác vụ cá nhân', createdAt: new Date('2026-01-01').toISOString() },
  { id: 'p-20', name: 'Tạo đơn xin nghỉ phép', code: 'LEAVE_CREATE', description: 'Gửi đơn nghỉ phép điện tử cho người quản lý duyệt', category: 'Hợp tác & Tác vụ cá nhân', createdAt: new Date('2026-01-01').toISOString() },
];

const mockRolesMap: Record<MockRoleName, Role> = {
  ADMIN: initialRoles[0],
  HR_MANAGER: initialRoles[1],
  PROJECT_MANAGER: initialRoles[2],
  DEVELOPER: initialRoles[3],
};

const mockUsers: Record<MockRoleName, User> = {
  ADMIN: {
    id: 'u-admin',
    email: 'admin@erp.company.com',
    fullName: 'Nguyễn Minh Hoàng',
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    phoneNumber: '0987654321',
    roleId: 'r-admin',
    departmentId: 'd-bod',
    levelId: 'l-dir',
    status: 'ACTIVE',
    joinDate: '2020-01-15',
    createdAt: '2020-01-15T00:00:00Z',
    role: mockRolesMap.ADMIN,
    department: { id: 'd-bod', name: 'Ban Giám Đốc', code: 'BOD', createdAt: '' },
    level: { id: 'l-dir', name: 'Director', code: 'DIR', createdAt: '' },
  },
  HR_MANAGER: {
    id: 'u-hr',
    email: 'tranthib@erp.company.com',
    fullName: 'Trần Thị Bích',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    phoneNumber: '0977123456',
    roleId: 'r-hr',
    departmentId: 'd-hr',
    levelId: 'l-mgr',
    status: 'ACTIVE',
    joinDate: '2021-03-20',
    createdAt: '2021-03-20T00:00:00Z',
    role: mockRolesMap.HR_MANAGER,
    department: { id: 'd-hr', name: 'Phòng Hành chính Nhân sự', code: 'HR_DEPT', createdAt: '' },
    level: { id: 'l-mgr', name: 'HR Manager', code: 'HRM', createdAt: '' },
  },
  PROJECT_MANAGER: {
    id: 'u-pm',
    email: 'lehoangnam@erp.company.com',
    fullName: 'Lê Hoàng Nam',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    phoneNumber: '0966778899',
    roleId: 'r-pm',
    departmentId: 'd-dev',
    levelId: 'l-lead',
    status: 'ACTIVE',
    joinDate: '2019-06-10',
    createdAt: '2019-06-10T00:00:00Z',
    role: mockRolesMap.PROJECT_MANAGER,
    department: { id: 'd-dev', name: 'Phòng Phát triển Phần mềm', code: 'DEV_DEPT', createdAt: '' },
    level: { id: 'l-lead', name: 'Technical Leader', code: 'TECH_LEAD', createdAt: '' },
  },
  DEVELOPER: {
    id: 'u-dev',
    email: 'phamvanminh@erp.company.com',
    fullName: 'Phạm Văn Minh',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    phoneNumber: '0955443322',
    roleId: 'r-dev',
    departmentId: 'd-dev',
    levelId: 'l-mid',
    status: 'ACTIVE',
    joinDate: '2023-02-01',
    createdAt: '2023-02-01T00:00:00Z',
    role: mockRolesMap.DEVELOPER,
    department: { id: 'd-dev', name: 'Phòng Phát triển Phần mềm', code: 'DEV_DEPT', createdAt: '' },
    level: { id: 'l-mid', name: 'Middle Developer', code: 'MID_DEV', createdAt: '' },
  },
};

// INITIAL MOCK MAPPINGS
const initialPermissionsMap: Record<string, string[]> = {
  ADMIN: [
    'ADMIN_DASHBOARD', 'USER_VIEW', 'USER_CREATE', 'USER_EDIT', 'USER_DELETE',
    'LEAVE_APPROVE', 'CONTRACT_VIEW', 'CONTRACT_EDIT', 'PROJECT_CREATE', 'PROJECT_EDIT'
  ],
  HR_MANAGER: [
    'HR_DASHBOARD', 'USER_VIEW', 'USER_CREATE', 'USER_EDIT',
    'CONTRACT_VIEW', 'CONTRACT_EDIT', 'LEAVE_APPROVE', 'TIMEKEEPING_VIEW', 'EVENT_CREATE'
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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [currentRole, setCurrentRole] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [presence, setPresence] = useState<'online' | 'offline' | 'away' | 'busy'>('online');

  // DYNAMIC LISTS
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissionsList, setPermissionsList] = useState<Permission[]>([]);
  const [permissions, setPermissions] = useState<Record<string, string[]>>({});

  useEffect(() => {
    // 1. Load Roles from LocalStorage or Seed
    const savedRolesStr = localStorage.getItem('erp_available_roles');
    let loadedRoles: Role[] = [];
    if (savedRolesStr) {
      try {
        loadedRoles = JSON.parse(savedRolesStr);
      } catch (e) {
        console.error("Failed to parse saved roles", e);
        loadedRoles = initialRoles;
      }
    } else {
      loadedRoles = initialRoles;
      localStorage.setItem('erp_available_roles', JSON.stringify(initialRoles));
    }
    setRoles(loadedRoles);

    // 2. Load Permissions from LocalStorage or Seed
    const savedPermsListStr = localStorage.getItem('erp_available_permissions');
    let loadedPermsList: Permission[] = [];
    if (savedPermsListStr) {
      try {
        loadedPermsList = JSON.parse(savedPermsListStr);
      } catch (e) {
        console.error("Failed to parse saved permissions list", e);
        loadedPermsList = initialPermissions;
      }
    } else {
      loadedPermsList = initialPermissions;
      localStorage.setItem('erp_available_permissions', JSON.stringify(initialPermissions));
    }
    setPermissionsList(loadedPermsList);

    // 3. Load Permissions Matrix mapping Roles -> codes[]
    const savedPermissions = localStorage.getItem('erp_custom_permissions');
    let loadedPermissions: Record<string, string[]> = {};
    if (savedPermissions) {
      try {
        loadedPermissions = JSON.parse(savedPermissions);
      } catch (e) {
        console.error("Failed to parse saved permissions matrix", e);
        loadedPermissions = initialPermissionsMap;
      }
    } else {
      loadedPermissions = initialPermissionsMap;
      localStorage.setItem('erp_custom_permissions', JSON.stringify(initialPermissionsMap));
    }
    setPermissions(loadedPermissions);

    // 4. Load User Presence from LocalStorage or Default
    const savedPresence = localStorage.getItem('erp_user_presence') as 'online' | 'offline' | 'away' | 'busy';
    const presenceToUse = savedPresence || 'online';
    setPresence(presenceToUse);

    // 5. Load current session role
    const savedRole = localStorage.getItem('erp_mock_role');
    const defaultRoleName = 'ADMIN';
    const roleToUse = savedRole || defaultRoleName;
    
    // Simulate setting dynamic user
    const matchedUser = mockUsers[roleToUse as MockRoleName];
    if (matchedUser) {
      setUser({ ...matchedUser, presence: presenceToUse });
      setCurrentRole(roleToUse);
    } else {
      // Fallback custom user
      const customRole = loadedRoles.find(r => r.name === roleToUse);
      setUser({
        id: `u-${roleToUse.toLowerCase()}`,
        email: `${roleToUse.toLowerCase()}@erp.company.com`,
        fullName: `Nguyễn Giả Lập (${roleToUse})`,
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        phoneNumber: '0900000000',
        roleId: customRole ? customRole.id : `r-${roleToUse.toLowerCase()}`,
        status: 'ACTIVE',
        presence: presenceToUse,
        joinDate: '2025-01-01',
        createdAt: '2025-01-01T00:00:00Z',
        role: customRole || { id: 'unknown', name: roleToUse, createdAt: '' },
      });
      setCurrentRole(roleToUse);
    }

    setLoading(false);
  }, []);

  const login = async (email: string): Promise<boolean> => {
    setLoading(true);
    let matchedRole: string | null = null;
    
    if (email.includes('admin')) matchedRole = 'ADMIN';
    else if (email.includes('hr')) matchedRole = 'HR_MANAGER';
    else if (email.includes('pm')) matchedRole = 'PROJECT_MANAGER';
    else if (email.includes('dev') || email !== '') matchedRole = 'DEVELOPER';

    if (matchedRole) {
      const matchedUser = mockUsers[matchedRole as MockRoleName];
      setUser(matchedUser ? { ...matchedUser, presence } : null);
      setCurrentRole(matchedRole);
      localStorage.setItem('erp_mock_role', matchedRole);
      setLoading(false);
      return true;
    }
    
    setLoading(false);
    return false;
  };

  const logout = () => {
    setUser(null);
    setCurrentRole(null);
    localStorage.removeItem('erp_mock_role');
  };

  const switchRole = (roleName: string) => {
    setLoading(true);
    const matchedUser = mockUsers[roleName as MockRoleName];
    if (matchedUser) {
      setUser({ ...matchedUser, presence });
    } else {
      const customRole = roles.find(r => r.name === roleName);
      setUser({
        id: `u-${roleName.toLowerCase()}`,
        email: `${roleName.toLowerCase()}@erp.company.com`,
        fullName: `Nguyễn Giả Lập (${roleName})`,
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        phoneNumber: '0900000000',
        roleId: customRole ? customRole.id : `r-${roleName.toLowerCase()}`,
        status: 'ACTIVE',
        presence,
        joinDate: '2025-01-01',
        createdAt: '2025-01-01T00:00:00Z',
        role: customRole || { id: 'unknown', name: roleName, createdAt: '' },
        department: { id: 'd-dev', name: 'Phòng Phát triển Phần mềm', code: 'DEV_DEPT', createdAt: '' },
        level: { id: 'l-mid', name: 'Middle Staff', code: 'MID_STAFF', createdAt: '' },
      });
    }
    setCurrentRole(roleName);
    localStorage.setItem('erp_mock_role', roleName);
    setLoading(false);
  };

  const updateUserPresence = (newPresence: 'online' | 'offline' | 'away' | 'busy') => {
    setPresence(newPresence);
    localStorage.setItem('erp_user_presence', newPresence);
    if (user) {
      setUser({ ...user, presence: newPresence });
    }
  };

  const hasPermission = (permissionCode: string): boolean => {
    if (!currentRole) return false;
    if (currentRole === 'ADMIN') return true;
    return permissions[currentRole]?.includes(permissionCode) || false;
  };

  const updatePermissions = (newPermissions: Record<string, string[]>) => {
    setPermissions(newPermissions);
    localStorage.setItem('erp_custom_permissions', JSON.stringify(newPermissions));
  };

  // ==========================================
  // DYNAMIC CRUD ACTIONS
  // ==========================================

  // Roles CRUD
  const addRole = (name: string, description: string) => {
    const formattedName = name.trim().toUpperCase().replace(/\s+/g, '_');
    if (!formattedName) return;
    if (roles.some(r => r.name === formattedName)) return;

    const newRole: Role = {
      id: `r-${Math.random().toString(36).substr(2, 9)}`,
      name: formattedName,
      description: description.trim(),
      createdAt: new Date().toISOString(),
    };

    const updatedRoles = [...roles, newRole];
    setRoles(updatedRoles);
    localStorage.setItem('erp_available_roles', JSON.stringify(updatedRoles));

    // Seed default permissions mapping for the new role
    const updatedPermissions = {
      ...permissions,
      [formattedName]: ['CHAT_WRITE', 'CONTRACT_VIEW_SELF', 'LEAVE_CREATE', 'TIMEKEEPING_CHECK'],
    };
    updatePermissions(updatedPermissions);
  };

  const updateRole = (id: string, name: string, description: string) => {
    const formattedName = name.trim().toUpperCase().replace(/\s+/g, '_');
    if (!formattedName) return;

    const oldRole = roles.find(r => r.id === id);
    if (!oldRole) return;

    const updatedRoles = roles.map(role => {
      if (role.id === id) {
        return { ...role, name: formattedName, description: description.trim() };
      }
      return role;
    });

    setRoles(updatedRoles);
    localStorage.setItem('erp_available_roles', JSON.stringify(updatedRoles));

    // If the role name changed, update the permissions matrix key
    if (oldRole.name !== formattedName) {
      const updatedPermissions = { ...permissions };
      updatedPermissions[formattedName] = updatedPermissions[oldRole.name] || [];
      delete updatedPermissions[oldRole.name];
      updatePermissions(updatedPermissions);
      
      // Update current role session if matches
      if (currentRole === oldRole.name) {
        setCurrentRole(formattedName);
        localStorage.setItem('erp_mock_role', formattedName);
      }
    }
  };

  const deleteRole = (id: string) => {
    const roleToDelete = roles.find(r => r.id === id);
    if (!roleToDelete) return;
    // Don't delete basic system roles to preserve stability
    if (['ADMIN', 'HR_MANAGER', 'PROJECT_MANAGER', 'DEVELOPER'].includes(roleToDelete.name)) return;

    const updatedRoles = roles.filter(role => role.id !== id);
    setRoles(updatedRoles);
    localStorage.setItem('erp_available_roles', JSON.stringify(updatedRoles));

    const updatedPermissions = { ...permissions };
    delete updatedPermissions[roleToDelete.name];
    updatePermissions(updatedPermissions);

    // If the deleted role was the active role, switch back to ADMIN
    if (currentRole === roleToDelete.name) {
      switchRole('ADMIN');
    }
  };

  // Permissions CRUD
  const addPermission = (name: string, code: string, description: string, category: string) => {
    const formattedCode = code.trim().toUpperCase().replace(/\s+/g, '_');
    if (!formattedCode) return;
    if (permissionsList.some(p => p.code === formattedCode)) return;

    const newPermission: Permission = {
      id: `p-${Math.random().toString(36).substr(2, 9)}`,
      name: name.trim(),
      code: formattedCode,
      description: description.trim(),
      category: category.trim() || 'Hệ thống',
      createdAt: new Date().toISOString(),
    };

    const updatedList = [...permissionsList, newPermission];
    setPermissionsList(updatedList);
    localStorage.setItem('erp_available_permissions', JSON.stringify(updatedList));
  };

  const updatePermission = (id: string, name: string, code: string, description: string, category: string) => {
    const formattedCode = code.trim().toUpperCase().replace(/\s+/g, '_');
    if (!formattedCode) return;

    const oldPermission = permissionsList.find(p => p.id === id);
    if (!oldPermission) return;

    const updatedList = permissionsList.map(p => {
      if (p.id === id) {
        return {
          ...p,
          name: name.trim(),
          code: formattedCode,
          description: description.trim(),
          category: category.trim() || 'Hệ thống',
        };
      }
      return p;
    });

    setPermissionsList(updatedList);
    localStorage.setItem('erp_available_permissions', JSON.stringify(updatedList));

    // If the permission code changed, update it in all roles mapping
    if (oldPermission.code !== formattedCode) {
      const updatedPermissions = { ...permissions };
      Object.keys(updatedPermissions).forEach(roleKey => {
        updatedPermissions[roleKey] = updatedPermissions[roleKey].map(c => 
          c === oldPermission.code ? formattedCode : c
        );
      });
      updatePermissions(updatedPermissions);
    }
  };

  const deletePermission = (id: string) => {
    const permissionToDelete = permissionsList.find(p => p.id === id);
    if (!permissionToDelete) return;

    const updatedList = permissionsList.filter(p => p.id !== id);
    setPermissionsList(updatedList);
    localStorage.setItem('erp_available_permissions', JSON.stringify(updatedList));

    // Remove this code from all role assignments in the matrix
    const updatedPermissions = { ...permissions };
    Object.keys(updatedPermissions).forEach(roleKey => {
      updatedPermissions[roleKey] = updatedPermissions[roleKey].filter(c => 
        c !== permissionToDelete.code
      );
    });
    updatePermissions(updatedPermissions);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      currentRole, 
      loading, 
      login, 
      logout, 
      switchRole, 
      hasPermission,
      
      presence,
      updateUserPresence,

      roles,
      permissionsList,
      permissions,
      
      addRole,
      updateRole,
      deleteRole,
      addPermission,
      updatePermission,
      deletePermission,
      updatePermissions
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
