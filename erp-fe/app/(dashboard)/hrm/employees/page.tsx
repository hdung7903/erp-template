'use client';

import { getErrorMessage } from '@/lib/errors';
import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { z } from 'zod';
import { fullNameSchema, emailSchema, optionalPhoneSchema, optionalCccdSchema } from '@/lib/validation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { CustomPagination } from '@/components/ui/custom-pagination';
import { 
  Search, 
  Plus, 
  Mail, 
  Phone, 
  Building, 
  Briefcase, 
  Calendar, 
  Shield, 
  CreditCard, 
  Sparkles,
  UserCheck,
  Award,
  ShieldAlert
} from 'lucide-react';
import { toast } from 'sonner';
import { employeeService, EmployeeDto } from '@/services/hrm';

const DEPARTMENTS = [
  { id: '11111111-1111-1111-1111-111111111111', name: 'Ban Giám Đốc' },
  { id: '22222222-2222-2222-2222-222222222222', name: 'Phòng Phát triển' },
  { id: '33333333-3333-3333-3333-333333333333', name: 'Hành chính Nhân sự' },
  { id: '44444444-4444-4444-4444-444444444444', name: 'Phòng QA' },
];

const LEVELS = [
  { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', name: 'Director' },
  { id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', name: 'HR Manager' },
  { id: 'cccccccc-cccc-cccc-cccc-cccccccccccc', name: 'Technical Leader' },
  { id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', name: 'Middle Developer' },
  { id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', name: 'Junior Developer' },
  { id: 'ffffffff-ffff-ffff-ffff-ffffffffffff', name: 'Intern' },
];

export default function EmployeesPage() {
  const { currentRole, hasPermission } = useAuth();
  
  // Filter States
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');
  
  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10); // Default to 10 for enterprise standard

  // Dialog States
  const [open, setOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<EmployeeDto | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    empId: string;
    fullName: string;
    currentStatus: 'ACTIVE' | 'INACTIVE';
  } | null>(null);

  // Form states
  const [fullName, setFullName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('22222222-2222-2222-2222-222222222222');
  const [role, setRole] = useState('Software Engineer');
  const [level, setLevel] = useState('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee');
  const [joinDate, setJoinDate] = useState('2026-06-01');
  const [skills, setSkills] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankName, setBankName] = useState('Techcombank');

  // Backend state
  const [employees, setEmployees] = useState<EmployeeDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalElements, setTotalElements] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const deptVal = deptFilter === 'ALL' ? undefined : deptFilter;
      const levelVal = levelFilter === 'ALL' ? undefined : levelFilter;
      
      const res = await employeeService.getEmployees(
        search || undefined,
        deptVal,
        levelVal,
        currentPage - 1,
        itemsPerPage
      );
      
      setEmployees(res.content || []);
      setTotalElements(res.totalElements || 0);
    } catch (error) {
      // Error toast is already shown by api-client
      console.error('Failed to fetch employees:', error);
      setEmployees([]);
      setTotalElements(0);
    } finally {
      setLoading(false);
    }
  };

  useAsyncEffect(() => {
    fetchEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetchEmployees is recreated each render; deps below are the triggers
  }, [search, deptFilter, levelFilter, currentPage, itemsPerPage]);

  // Zod schema for the entire onboard form — mirrors BE OnboardEmployeeRequest @Valid constraints
  const onboardFormSchema = z.object({
    fullName: fullNameSchema,
    email: emailSchema,
    phone: optionalPhoneSchema,
    nationalId: optionalCccdSchema,
    department: z.string().min(1, 'Vui lòng chọn phòng ban'),
    role: z.string().min(1, 'Chức vụ không được để trống'),
    level: z.string().min(1, 'Vui lòng chọn cấp bậc'),
    joinDate: z.string().min(1, 'Vui lòng chọn ngày vào làm'),
  });

  const validateForm = (): boolean => {
    const result = onboardFormSchema.safeParse({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      nationalId: nationalId.trim() || undefined,
      department,
      role: role.trim(),
      level,
      joinDate,
    });

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((err: z.ZodIssue) => {
        const field = err.path[0] as string;
        if (field && !fieldErrors[field]) {
          fieldErrors[field] = err.message;
        }
      });
      setErrors(fieldErrors);
      return false;
    }

    setErrors({});
    return true;
  };

  useAsyncEffect(() => {
    if (!open) {
      setErrors({});
    }
  }, [open]);

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error('Vui lòng kiểm tra và điền đầy đủ/chính xác thông tin nhân sự bắt buộc.');
      return;
    }

    setIsSubmitting(true);
    try {
      await employeeService.onboardEmployee({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        identityNumber: nationalId.trim(),
        departmentId: department,
        levelId: level,
        joinDate,
        skills: skills ? skills.split(',').map((s) => s.trim()) : ['Office Suite'],
        bankName,
        bankAccount: bankAccount.trim(),
        roleName: role.trim() || undefined,
      });

      toast.success(`Tiếp nhận chính thức nhân viên ${fullName} thành công.`);
      setOpen(false);
      
      // Reset Form
      setFullName('');
      setEmail('');
      setPhone('');
      setSkills('');
      setNationalId('');
      setBankAccount('');
      setErrors({});
      setCurrentPage(1);
      fetchEmployees();
    } catch (error) {
      toast.error(getErrorMessage(error) || 'Lỗi tiếp nhận nhân viên.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const triggerToggleStatus = (empId: string, fullName: string, currentStatus: 'ACTIVE' | 'INACTIVE') => {
    setConfirmAction({ empId, fullName, currentStatus });
    setConfirmOpen(true);
  };

  const executeToggleStatus = async () => {
    if (!confirmAction) return;
    const { empId, currentStatus } = confirmAction;
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

    try {
      setIsSubmitting(true);
      setConfirmOpen(false);
      await employeeService.updateEmployeeStatus(empId, newStatus);
      toast.success(newStatus === 'ACTIVE' ? 'Kích hoạt tài khoản nhân sự thành công.' : 'Khóa tài khoản nhân sự thành công.');
      
      // Update locally selected employee status to instantly update modal
      setSelectedEmp(prev => prev ? { ...prev, status: newStatus } : null);
      
      // Fetch fresh list
      fetchEmployees();
    } catch (error) {
      toast.error(getErrorMessage(error) || 'Lỗi cập nhật trạng thái nhân viên.');
    } finally {
      setIsSubmitting(false);
      setConfirmAction(null);
    }
  };

  // Reset pagination on filter change
  useAsyncEffect(() => {
    setCurrentPage(1);
  }, [search, deptFilter, levelFilter]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Hồ sơ Nhân viên</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Quản lý thông tin cá nhân, vị trí công tác và hồ sơ điện tử của tất cả nhân sự trong công ty.
          </p>
        </div>

        {/* Add Employee Dialog Form */}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-2 py-5 px-5 text-xs tracking-wider uppercase shrink-0 transition-transform active:scale-95 duration-100">
              <Plus className="h-4 w-4" /> Tiếp nhận nhân sự mới
            </Button>
          </DialogTrigger>
          
          <DialogContent className="sm:max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 dark:bg-zinc-950 max-h-[90vh] overflow-y-auto p-0 gap-0">
            <form onSubmit={handleAddEmployee}>
              <div className="p-6 pb-4 border-b border-zinc-100 dark:border-zinc-900/60">
                <DialogHeader>
                  <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                    <UserCheck className="h-5 w-5 text-indigo-500" /> Tiếp nhận Nhân viên Mới
                  </DialogTitle>
                  <DialogDescription className="text-xxs text-zinc-400">
                    Khai báo hồ sơ điện tử chính thức để lưu trữ thông tin công việc, phòng ban và tài khoản nhận lương của nhân sự.
                  </DialogDescription>
                </DialogHeader>
              </div>

              <div className="p-6 space-y-6">
                
                {/* Section 1: Hồ sơ cá nhân */}
                <div className="space-y-3">
                  <h4 className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
                    1. Thông tin cá nhân cơ bản
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="fullname" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Họ và tên <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="fullname"
                        placeholder="Nguyễn Văn A"
                        value={fullName}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (errors.fullName) setErrors(prev => { const copy = { ...prev }; delete copy.fullName; return copy; });
                        }}
                        className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs ${errors.fullName ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                      />
                      {errors.fullName && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.fullName}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="email" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Email công ty <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="a.nguyen@hdung7903.id.vn"
                        value={email}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors(prev => { const copy = { ...prev }; delete copy.email; return copy; });
                        }}
                        className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs ${errors.email ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                      />
                      {errors.email && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.email}</p>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="phone" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Số điện thoại
                      </Label>
                      <Input
                        id="phone"
                        placeholder="09xxxxxxxx (Tùy chọn)"
                        value={phone}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors(prev => { const copy = { ...prev }; delete copy.phone; return copy; });
                        }}
                        className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs ${errors.phone ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                      />
                      {errors.phone && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.phone}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="nationalId" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Số CCCD
                      </Label>
                      <Input
                        id="nationalId"
                        placeholder="001xxxxxxxxxx (Tùy chọn)"
                        value={nationalId}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setNationalId(e.target.value);
                          if (errors.nationalId) setErrors(prev => { const copy = { ...prev }; delete copy.nationalId; return copy; });
                        }}
                        className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs font-mono ${errors.nationalId ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                      />
                      {errors.nationalId && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.nationalId}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section 2: Vị trí công tác */}
                <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                  <h4 className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
                    2. Vị trí & Phòng ban
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="dept" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Phòng ban <span className="text-rose-500">*</span>
                      </Label>
                      <Select value={department} onValueChange={(val) => {
                        setDepartment(val);
                        if (errors.department) setErrors(prev => { const copy = { ...prev }; delete copy.department; return copy; });
                      }}>
                        <SelectTrigger id="dept" disabled={isSubmitting} className={`w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs ${errors.department ? 'border-rose-500' : ''}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 z-[100]">
                          {DEPARTMENTS.map((dept) => (
                            <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.department && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.department}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="role" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Chức vụ <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="role"
                        placeholder="Ví dụ: Frontend Developer"
                        value={role}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setRole(e.target.value);
                          if (errors.role) setErrors(prev => { const copy = { ...prev }; delete copy.role; return copy; });
                        }}
                        className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs ${errors.role ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                      />
                      {errors.role && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.role}</p>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="level" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Cấp bậc <span className="text-rose-500">*</span>
                      </Label>
                      <Select value={level} onValueChange={(val) => {
                        setLevel(val);
                        if (errors.level) setErrors(prev => { const copy = { ...prev }; delete copy.level; return copy; });
                      }}>
                        <SelectTrigger id="level" disabled={isSubmitting} className={`w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs ${errors.level ? 'border-rose-500' : ''}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 z-[100]">
                          {LEVELS.map((lvl) => (
                            <SelectItem key={lvl.id} value={lvl.id}>{lvl.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.level && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.level}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="joinDate" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Ngày vào làm <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="joinDate"
                        type="date"
                        value={joinDate}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setJoinDate(e.target.value);
                          if (errors.joinDate) setErrors(prev => { const copy = { ...prev }; delete copy.joinDate; return copy; });
                        }}
                        className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs ${errors.joinDate ? 'border-rose-500' : ''}`}
                      />
                      {errors.joinDate && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.joinDate}</p>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="skills" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Kỹ năng (ngăn cách bằng dấu phẩy)</Label>
                    <Input
                      id="skills"
                      placeholder="Ví dụ: React, Next.js, TypeScript"
                      value={skills}
                      disabled={isSubmitting}
                      onChange={(e) => setSkills(e.target.value)}
                      className="rounded-xl w-full dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs"
                    />
                  </div>
                </div>

                {/* Section 3: Thông tin nhận lương */}
                <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                  <h4 className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
                    3. Thông tin thanh toán (Lương)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="bankName" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Ngân hàng giao dịch</Label>
                      <Select value={bankName} onValueChange={setBankName}>
                        <SelectTrigger id="bankName" disabled={isSubmitting} className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 z-[100]">
                          <SelectItem value="Techcombank">Techcombank</SelectItem>
                          <SelectItem value="Vietcombank">Vietcombank</SelectItem>
                          <SelectItem value="TPBank">TPBank</SelectItem>
                          <SelectItem value="MB Bank">MB Bank</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="bankAcc" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Số tài khoản
                      </Label>
                      <Input
                        id="bankAcc"
                        placeholder="Nhập số tài khoản (Tùy chọn)"
                        value={bankAccount}
                        disabled={isSubmitting}
                        onChange={(e) => setBankAccount(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>

              </div>

              <div className="p-6 border-t border-zinc-100 dark:border-zinc-900/60 bg-zinc-50/50 dark:bg-zinc-950/20 flex gap-3 justify-end rounded-b-2xl">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-4 text-xs font-semibold"
                >
                  Hủy bỏ
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 px-6 text-xs"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-500 fill-amber-500" /> {isSubmitting ? 'Đang tiếp nhận...' : 'Tiếp nhận chính thức'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters Area with Dropdowns for position and department */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white dark:bg-zinc-950 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800/80 shadow-xs">
        
        {/* Search input - ONLY searches by Name (fullName) */}
        <div className="relative w-full md:w-80">
          <Search className="absolute top-2.5 left-3.5 h-4 w-4 text-zinc-400" />
          <Input
            placeholder="Tìm theo họ và tên..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 rounded-xl dark:bg-zinc-900/30 dark:border-zinc-800 text-xs"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          {/* Department Filter */}
          <div className="w-full sm:w-48">
            <Select value={deptFilter} onValueChange={setDeptFilter}>
              <SelectTrigger className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-900/30 text-xs h-9">
                <SelectValue placeholder="Lọc phòng ban" />
              </SelectTrigger>
              <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xs">
                <SelectItem value="ALL">Tất cả phòng ban</SelectItem>
                {DEPARTMENTS.map((dept) => (
                  <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Level Filter (Position / Chức vụ / Cấp bậc) */}
          <div className="w-full sm:w-48">
            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-900/30 text-xs h-9">
                <SelectValue placeholder="Lọc cấp bậc" />
              </SelectTrigger>
              <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xs">
                <SelectItem value="ALL">Tất cả cấp bậc</SelectItem>
                {LEVELS.map((lvl) => (
                  <SelectItem key={lvl.id} value={lvl.id}>{lvl.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

      </div>

      {/* Employees Grid */}
      {loading ? (
        <div className="text-center py-12 text-zinc-500 dark:text-zinc-400 text-xs">
          Đang tải danh sách nhân sự...
        </div>
      ) : employees.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 animate-in fade-in duration-300">
          {employees.map((emp) => {
            const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(emp.fullName)}`;
            return (
              <Card key={emp.id} className="group hover:shadow-md transition-all duration-300 dark:border-zinc-800 dark:bg-zinc-950/40 flex flex-col justify-between">
                <CardHeader className="p-6 pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-14 w-14 border-2 border-zinc-100 group-hover:border-zinc-200 dark:border-zinc-800 transition-all duration-300">
                        <AvatarImage src={avatarUrl} alt={emp.fullName} />
                        <AvatarFallback className="bg-zinc-100 font-bold text-lg dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                          {emp.fullName.split(' ').pop()?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-0.5">
                        <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-amber-500 transition-colors duration-200">{emp.fullName}</CardTitle>
                        <p className="text-xxs text-zinc-400 dark:text-zinc-500 flex items-center gap-1">
                          <Briefcase className="h-3 w-3" /> {emp.role || 'Chưa cập nhật'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <Badge className="bg-zinc-100 text-zinc-700 hover:bg-zinc-200 border-none shadow-none font-semibold text-[10px] py-0.5 px-2 dark:bg-zinc-900 dark:text-zinc-400">
                        {emp.level || 'Chưa cập nhật'}
                      </Badge>
                      {emp.status === 'ACTIVE' ? (
                        <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border-none shadow-none font-bold text-[9px] py-0.5 px-2 dark:bg-emerald-950/20 dark:text-emerald-400">
                          Hoạt động
                        </Badge>
                      ) : (
                        <Badge className="bg-rose-50 text-rose-700 hover:bg-rose-50 border-none shadow-none font-bold text-[9px] py-0.5 px-2 dark:bg-rose-950/20 dark:text-rose-400 animate-pulse">
                          Đã khóa
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6 pt-0 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2 border-t border-zinc-100 dark:border-zinc-900/60 pt-3 text-xs">
                    <div className="flex items-center text-zinc-500 dark:text-zinc-400 gap-2">
                      <Building className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                      <span>Phòng ban: <strong className="font-semibold text-zinc-700 dark:text-zinc-300">{emp.department || 'Chưa xếp phòng'}</strong></span>
                    </div>
                    <div className="flex items-center text-zinc-500 dark:text-zinc-400 gap-2">
                      <Mail className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate">{emp.email}</span>
                    </div>
                    <div className="flex items-center text-zinc-500 dark:text-zinc-400 gap-2">
                      <Phone className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                      <span>{emp.phone}</span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    {/* Skills badges */}
                    <div className="flex flex-wrap gap-1">
                      {emp.skills && emp.skills.slice(0, 3).map((skill, idx) => (
                        <Badge key={idx} variant="outline" className="text-[9px] py-0 px-1.5 border-zinc-200 dark:border-zinc-800 text-zinc-500 font-medium">
                          {skill}
                        </Badge>
                      ))}
                      {emp.skills && emp.skills.length > 3 && (
                        <Badge variant="outline" className="text-[9px] py-0 px-1.5 border-zinc-200 dark:border-zinc-800 text-zinc-400 font-medium">
                          +{emp.skills.length - 3}
                        </Badge>
                      )}
                    </div>

                    {/* Detail Trigger */}
                    <Button
                      variant="outline"
                      className="w-full text-xxs h-8 rounded-lg border-zinc-200 dark:border-zinc-800 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 font-semibold"
                      onClick={() => {
                        setSelectedEmp(emp);
                        setDetailOpen(true);
                      }}
                    >
                      Chi tiết hồ sơ điện tử
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40 text-center p-12">
          <CardContent className="space-y-2">
            <Building className="h-10 w-10 mx-auto text-zinc-400" />
            <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300">Không tìm thấy nhân sự nào</h3>
            <p className="text-xxs text-zinc-400 max-w-xs mx-auto">Vui lòng điều chỉnh bộ lọc hoặc từ khóa tìm kiếm để nhận kết quả phù hợp.</p>
          </CardContent>
        </Card>
      )}

      {/* Reusable Pagination Controls */}
      <CustomPagination
        totalItems={totalElements}
        currentPage={currentPage}
        itemsPerPage={itemsPerPage}
        onPageChange={setCurrentPage}
        onItemsPerPageChange={setItemsPerPage}
        itemName="nhân sự"
      />

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 dark:bg-zinc-950 p-6">
          {selectedEmp && (
            <div>
              <DialogHeader className="flex flex-row items-center gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-900/60">
                <Avatar className="h-16 w-16 border-2 border-zinc-100 dark:border-zinc-800">
                  <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(selectedEmp.fullName)}`} alt={selectedEmp.fullName} />
                  <AvatarFallback className="bg-zinc-100 font-bold text-lg dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                    {selectedEmp.fullName.split(' ').pop()?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <DialogTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{selectedEmp.fullName}</DialogTitle>
                    {selectedEmp.status === 'ACTIVE' ? (
                      <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border-none shadow-none font-bold text-[8px] py-0.2 px-1.5 dark:bg-emerald-950/20 dark:text-emerald-400">
                        Active
                      </Badge>
                    ) : (
                      <Badge className="bg-rose-50 text-rose-700 hover:bg-rose-50 border-none shadow-none font-bold text-[8px] py-0.2 px-1.5 dark:bg-rose-950/20 dark:text-rose-400 animate-pulse">
                        Inactive
                      </Badge>
                    )}
                  </div>
                  <p className="text-xxs text-zinc-400 dark:text-zinc-500 font-medium">{selectedEmp.level || 'Chưa cập nhật'} • {selectedEmp.role || 'Chưa cập nhật'}</p>
                </div>
              </DialogHeader>

              <div className="py-6 space-y-5 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1 tracking-wider">
                      <Shield className="h-3.5 w-3.5 text-zinc-400" /> Số định danh (CCCD)
                    </span>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-300 font-mono tracking-wider">{selectedEmp.identityNumber}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1 tracking-wider">
                      <Calendar className="h-3.5 w-3.5 text-zinc-400" /> Ngày tiếp nhận
                    </span>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-300">{selectedEmp.joinDate}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-zinc-100 dark:border-zinc-900/60 pt-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1 tracking-wider">
                      <CreditCard className="h-3.5 w-3.5 text-zinc-400" /> Tài khoản ngân hàng
                    </span>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-300 font-mono">{selectedEmp.bankAccount}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1 tracking-wider">
                      <Building className="h-3.5 w-3.5 text-zinc-400" /> Ngân hàng giao dịch
                    </span>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-300">{selectedEmp.bankName}</span>
                  </div>
                </div>

                <div className="space-y-2 border-t border-zinc-100 dark:border-zinc-900/60 pt-4">
                  <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1 tracking-wider">
                    <Award className="h-3.5 w-3.5 text-zinc-400" /> Kỹ năng chuyên môn
                  </span>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {selectedEmp.skills && selectedEmp.skills.map((skill, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xxs px-2.5 py-0.5 border-none shadow-none font-semibold text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action buttons inside Detail dialog */}
              <div className="flex gap-2 justify-end border-t border-zinc-100 dark:border-zinc-900/60 pt-4 mt-2">
                {(currentRole === 'ADMIN' || hasPermission('HRM_WRITE')) && (
                  <Button
                    variant="outline"
                    disabled={isSubmitting}
                    onClick={() => triggerToggleStatus(selectedEmp.id, selectedEmp.fullName, selectedEmp.status)}
                    className={`text-xxs h-9 rounded-xl font-bold transition-all px-4 ${
                      selectedEmp.status === 'ACTIVE'
                        ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 hover:text-rose-800 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/50'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50'
                    }`}
                  >
                    {isSubmitting ? (
                      'Đang xử lý...'
                    ) : selectedEmp.status === 'ACTIVE' ? (
                      <>Khóa tài khoản (Inactive)</>
                    ) : (
                      <>Kích hoạt tài khoản (Active)</>
                    )}
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() => setDetailOpen(false)}
                  className="text-xxs h-9 rounded-xl font-bold px-4 border-zinc-200 dark:border-zinc-800"
                >
                  Đóng
                </Button>
              </div>

            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm Dialog Alert (Thay thế window.confirm bằng Radix UI Dialog tuyệt đẹp) */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-[400px] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md p-6 shadow-xl animate-in fade-in zoom-in-95 duration-200">
          <DialogHeader className="space-y-3">
            <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
              confirmAction?.currentStatus === 'ACTIVE'
                ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400'
                : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400'
            }`}>
              {confirmAction?.currentStatus === 'ACTIVE' ? (
                <ShieldAlert className="h-6 w-6" />
              ) : (
                <UserCheck className="h-6 w-6" />
              )}
            </div>
            <DialogTitle className="text-center text-base font-bold text-zinc-900 dark:text-zinc-50">
              {confirmAction?.currentStatus === 'ACTIVE' ? 'Xác nhận khóa tài khoản' : 'Xác nhận kích hoạt'}
            </DialogTitle>
            <DialogDescription className="text-center text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              {confirmAction?.currentStatus === 'ACTIVE' ? (
                <>
                  Bạn có chắc chắn muốn khóa quyền truy cập hệ thống của nhân viên{' '}
                  <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">{confirmAction?.fullName}</strong>? Nhân viên này sẽ không thể đăng nhập hoặc thực hiện bất kỳ thao tác nào.
                </>
              ) : (
                <>
                  Bạn có chắc chắn muốn khôi phục quyền truy cập hệ thống của nhân viên{' '}
                  <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">{confirmAction?.fullName}</strong>?
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="flex gap-3 justify-center mt-6">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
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
              onClick={executeToggleStatus}
              disabled={isSubmitting}
              className={`rounded-xl flex-1 text-xs font-bold h-10 text-white ${
                confirmAction?.currentStatus === 'ACTIVE'
                  ? 'bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600'
                  : 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600'
              }`}
            >
              {isSubmitting ? 'Đang xử lý...' : confirmAction?.currentStatus === 'ACTIVE' ? 'Khóa tài khoản' : 'Kích hoạt'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
