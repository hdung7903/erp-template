'use client';

import { apiFetch } from '@/lib/api-client';
import type { Require, Schemas } from '@/types/api';

// ==========================================
// DATA TRANSFER OBJECTS (TYPES)
// ==========================================

export type EmployeeDto = Require<
  Schemas['EmployeeDto'],
  'id' | 'fullName' | 'email' | 'phone' | 'joinDate' | 'skills' | 'identityNumber' | 'bankAccount' | 'bankName'
> & { status: 'ACTIVE' | 'INACTIVE' };

export interface OnboardEmployeeRequest {
  fullName: string;
  email: string;
  phone: string;
  identityNumber: string;
  departmentId: string;
  levelId?: string;
  joinDate: string; // ISO date format YYYY-MM-DD
  skills?: string[];
  bankName: string;
  bankAccount: string;
  roleName?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
}

export type ContractDto = Require<
  Schemas['ContractDto'],
  'id' | 'userId' | 'contractCode' | 'startDate' | 'basicSalary' | 'salaryEffectiveDate'
> & {
  contractType: 'PROBATION' | 'FIXED_TERM' | 'PERMANENT';
  status: 'ACTIVE' | 'EXPIRED' | 'TERMINATED';
};

export interface CreateContractRequest {
  userId: string;
  contractCode: string;
  contractType: 'PROBATION' | 'FIXED_TERM' | 'PERMANENT';
  startDate: string;
  endDate?: string;
  basicSalary: number;
  allowances?: string; // Will parse to JSON in backend or client
  insuranceInfo?: string;
  salaryEffectiveDate: string;
}

export type LeaveBalanceDto = Require<
  Schemas['LeaveBalanceDto'],
  'id' | 'userId' | 'year' | 'totalAllowed' | 'used' | 'remaining'
>;

export type LeaveRequestDto = Require<
  Schemas['LeaveRequestDto'],
  'id' | 'userId' | 'startDate' | 'endDate' | 'totalDays' | 'reason' | 'createdAt'
> & {
  leaveType: 'ANNUAL' | 'SICK' | 'UNPAID' | 'MATERNITY';
  status: 'PENDING' | 'APPROVED_BY_PM' | 'APPROVED' | 'REJECTED';
};

export interface SubmitLeaveRequest {
  leaveType: 'ANNUAL' | 'SICK' | 'UNPAID' | 'MATERNITY';
  startDate: string; // ISO DateTime
  endDate: string; // ISO DateTime
  totalDays: number;
  reason: string;
  handoverPersonId?: string;
}

export interface LeaveApprovalRequest {
  comment?: string;
}

export type TimekeepingDto = Require<Schemas['TimekeepingDto'], 'id' | 'userId' | 'workDate'> & {
  status: 'NORMAL' | 'LATE' | 'EARLY' | 'ABSENT';
};

export interface PunchTimeRequest {
  punchType: 'CHECK_IN' | 'CHECK_OUT';
  gpsCoordinates?: string;
}

// ==========================================
// API SERVICES IMPLEMENTATION
// ==========================================

export const employeeService = {
  getEmployees: (
    search?: string,
    departmentId?: string,
    levelId?: string,
    page: number = 0,
    size: number = 10
  ) => {
    return apiFetch<PageResponse<EmployeeDto>>('/api/v1/hrm/employees', {
      method: 'GET',
      params: { search, departmentId, levelId, page, size },
    });
  },

  onboardEmployee: (request: OnboardEmployeeRequest) => {
    return apiFetch<EmployeeDto>('/api/v1/hrm/employees', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  updateEmployeeStatus: (id: string, status: 'ACTIVE' | 'INACTIVE') => {
    return apiFetch<EmployeeDto>(`/api/v1/hrm/employees/${id}/status`, {
      method: 'PUT',
      params: { status },
    });
  },
};

export const contractService = {
  createContract: (request: CreateContractRequest) => {
    return apiFetch<ContractDto>('/api/v1/hrm/contracts', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  getContracts: (status?: string) => {
    return apiFetch<ContractDto[]>('/api/v1/hrm/contracts', {
      method: 'GET',
      params: { status },
    });
  },

  getContractsByUserId: (userId: string) => {
    return apiFetch<ContractDto[]>(`/api/v1/hrm/contracts/employee/${userId}`, {
      method: 'GET',
    });
  },
};

export const leaveService = {
  getMyBalance: (year?: number) => {
    return apiFetch<LeaveBalanceDto>('/api/v1/hrm/leaves/balance', {
      method: 'GET',
      params: { year },
    });
  },

  getLeaveRequests: (status?: string) => {
    return apiFetch<LeaveRequestDto[]>('/api/v1/hrm/leaves/requests', {
      method: 'GET',
      params: { status },
    });
  },

  submitLeaveRequest: (request: SubmitLeaveRequest) => {
    return apiFetch<LeaveRequestDto>('/api/v1/hrm/leaves/requests', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  approveRequest: (id: string, action: 'APPROVE' | 'REJECT', comment?: string) => {
    return apiFetch<LeaveRequestDto>(`/api/v1/hrm/leaves/requests/${id}/approve`, {
      method: 'POST',
      params: { action },
      body: JSON.stringify({ comment }),
    });
  },
};

export const timekeepingService = {
  punchTime: (request: PunchTimeRequest) => {
    return apiFetch<TimekeepingDto>('/api/v1/hrm/timekeeping/punch', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  getMyHistory: (startDate?: string, endDate?: string) => {
    return apiFetch<TimekeepingDto[]>('/api/v1/hrm/timekeeping/history', {
      method: 'GET',
      params: { startDate, endDate },
    });
  },
};
