export interface Role {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

export interface Permission {
  id: string;
  name: string;
  code: string;
  description?: string;
  category?: string;
  createdAt: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description?: string;
  createdAt: string;
}

export interface JobLevel {
  id: string;
  name: string;
  code: string;
  description?: string;
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  phoneNumber?: string;
  roleId: string;
  departmentId?: string;
  levelId?: string;
  status: 'ACTIVE' | 'INACTIVE';
  presence?: 'online' | 'offline' | 'away' | 'busy';
  joinDate: string;
  createdAt: string;
  
  // Populated fields
  role?: Role;
  department?: Department;
  level?: JobLevel;
}

export interface Contract {
  id: string;
  userId: string;
  contractCode: string;
  contractType: 'PROBATION' | 'FIXED_TERM' | 'PERMANENT';
  startDate: string;
  endDate?: string;
  basicSalary: number;
  salaryEffectiveDate: string;
  status: 'ACTIVE' | 'EXPIRED' | 'TERMINATED';
  
  user?: User;
}

export interface LeaveBalance {
  id: string;
  userId: string;
  year: number;
  totalAllowed: number;
  used: number;
  remaining: number;
  createdAt: string;
  updatedAt: string;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  leaveType: 'ANNUAL' | 'SICK' | 'UNPAID' | 'MATERNITY';
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: 'PENDING' | 'APPROVED_BY_PM' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
  createdAt: string;
  
  user?: User;
  approver?: User;
}

export interface Timekeeping {
  id: string;
  userId: string;
  workDate: string;
  checkIn?: string;
  checkOut?: string;
  ipAddress?: string;
  gpsCoordinates?: string;
  status: 'NORMAL' | 'LATE' | 'EARLY' | 'ABSENT';
  
  user?: User;
}
