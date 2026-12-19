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
import { DEPARTMENTS, LEVELS } from '@/features/employees/constants';
import { OnboardEmployeeDialog } from '@/features/employees/onboard-employee-dialog';
import { EmployeeDetailDialog } from '@/features/employees/employee-detail-dialog';
import { ToggleStatusDialog } from '@/features/employees/toggle-status-dialog';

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

        <OnboardEmployeeDialog onCreated={() => { setCurrentPage(1); fetchEmployees(); }} />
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

      <EmployeeDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        employee={selectedEmp}
        isSubmitting={isSubmitting}
        onToggleStatus={triggerToggleStatus}
      />

      <ToggleStatusDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        confirmAction={confirmAction}
        isSubmitting={isSubmitting}
        onConfirm={executeToggleStatus}
      />
    </div>
  );
}
