'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
  ChevronLeft,
  ChevronRight,
  UserCheck,
  Award
} from 'lucide-react';
import { toast } from 'sonner';

interface EmployeeItem {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  role: string;
  level: string;
  joinDate: string;
  skills: string[];
  avatar: string;
  nationalId: string;
  bankAccount: string;
  bankName: string;
}

export default function EmployeesPage() {
  const { hasPermission } = useAuth();
  
  // Filter States
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');
  
  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10); // Default to 10 for enterprise standard

  // Dialog States
  const [open, setOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<EmployeeItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Development');
  const [role, setRole] = useState('Software Engineer');
  const [level, setLevel] = useState('Junior');
  const [joinDate, setJoinDate] = useState('2026-06-01');
  const [skills, setSkills] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankName, setBankName] = useState('Techcombank');

  const [employees, setEmployees] = useState<EmployeeItem[]>([
    {
      id: 'EMP-001',
      fullName: 'Trần Thị Bích',
      email: 'bich.tran@company.com',
      phone: '0981234567',
      department: 'Development',
      role: 'Frontend Developer',
      level: 'Senior',
      joinDate: '2024-03-15',
      skills: ['React', 'Next.js', 'TailwindCSS', 'TypeScript'],
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      nationalId: '001198004562',
      bankAccount: '19034562771018',
      bankName: 'Techcombank',
    },
    {
      id: 'EMP-002',
      fullName: 'Phạm Văn Minh',
      email: 'minh.pham@company.com',
      phone: '0977654321',
      department: 'Development',
      role: 'Backend Developer',
      level: 'Middle',
      joinDate: '2025-01-10',
      skills: ['Node.js', 'PostgreSQL', 'Docker', 'NestJS'],
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      nationalId: '001195002134',
      bankAccount: '10294857201',
      bankName: 'Vietcombank',
    },
    {
      id: 'EMP-003',
      fullName: 'Nguyễn Hoàng Nam',
      email: 'nam.nguyen@company.com',
      phone: '0912444888',
      department: 'QA & QC',
      role: 'QA Engineer',
      level: 'Junior',
      joinDate: '2025-11-01',
      skills: ['Selenium', 'Jira', 'API Testing', 'Cypress'],
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      nationalId: '002199005432',
      bankAccount: '0491000284752',
      bankName: 'Vietcombank',
    },
    {
      id: 'EMP-004',
      fullName: 'Lê Hoàng Hải',
      email: 'hai.le@company.com',
      phone: '0903888999',
      department: 'HR & Admin',
      role: 'HR Specialist',
      level: 'Senior',
      joinDate: '2023-08-01',
      skills: ['Recruitment', 'Payroll', 'Employee Relations'],
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      nationalId: '001192004455',
      bankAccount: '1902847582910',
      bankName: 'Techcombank',
    },
  ]);

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !phone.trim() || !nationalId.trim() || !bankAccount.trim()) {
      toast.error('Vui lòng nhập đầy đủ thông tin nhân sự bắt buộc.');
      return;
    }

    const newEmp: EmployeeItem = {
      id: `EMP-${Math.floor(100 + Math.random() * 900)}`,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      department,
      role: role.trim(),
      level,
      joinDate,
      skills: skills ? skills.split(',').map((s) => s.trim()) : ['Office Suite'],
      avatar: `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 900000)}?w=150`,
      nationalId: nationalId.trim(),
      bankAccount: bankAccount.trim(),
      bankName,
    };

    setEmployees((prev) => [...prev, newEmp]);
    setOpen(false);
    toast.success(`Tiếp nhận chính thức nhân viên ${fullName} thành công.`);

    // Reset Form
    setFullName('');
    setEmail('');
    setPhone('');
    setSkills('');
    setNationalId('');
    setBankAccount('');
    setCurrentPage(1); // Reset page to 1 to see the new entry if sorted
  };

  // Reset pagination on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, deptFilter, levelFilter]);

  // Filters mapping - SEARCH ONLY BY NAME (fullName)
  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch = emp.fullName.toLowerCase().includes(search.toLowerCase());
    const matchesDept = deptFilter === 'ALL' || emp.department === deptFilter;
    const matchesLevel = levelFilter === 'ALL' || emp.level === levelFilter;
    
    return matchesSearch && matchesDept && matchesLevel;
  });

  // Pagination Logic
  const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * itemsPerPage;
  const paginatedEmployees = filteredEmployees.slice(startIndex, startIndex + itemsPerPage);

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
                        onChange={(e) => setFullName(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="email" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Email công ty <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="a.nguyen@company.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="phone" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Số điện thoại <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="phone"
                        placeholder="09xxxxxxxx"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="nationalId" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Số CCCD <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="nationalId"
                        placeholder="001xxxxxxxxxx"
                        value={nationalId}
                        onChange={(e) => setNationalId(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs font-mono"
                      />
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
                      <Label htmlFor="dept" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Phòng ban</Label>
                      <Select value={department} onValueChange={setDepartment}>
                        <SelectTrigger id="dept" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800">
                          <SelectItem value="Development">Development</SelectItem>
                          <SelectItem value="QA & QC">QA & QC</SelectItem>
                          <SelectItem value="HR & Admin">HR & Admin</SelectItem>
                          <SelectItem value="Business Analyst">Business Analyst</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="role" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Chức vụ</Label>
                      <Input
                        id="role"
                        placeholder="Ví dụ: Frontend Developer"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 focus:ring-2 focus:ring-indigo-500/20 text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="level" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Cấp bậc</Label>
                      <Select value={level} onValueChange={setLevel}>
                        <SelectTrigger id="level" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800">
                          <SelectItem value="Intern">Intern</SelectItem>
                          <SelectItem value="Junior">Junior</SelectItem>
                          <SelectItem value="Middle">Middle</SelectItem>
                          <SelectItem value="Senior">Senior</SelectItem>
                          <SelectItem value="Lead">Lead</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="joinDate" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Ngày vào làm</Label>
                      <Input
                        id="joinDate"
                        type="date"
                        value={joinDate}
                        onChange={(e) => setJoinDate(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="skills" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Kỹ năng (ngăn cách bằng dấu phẩy)</Label>
                    <Input
                      id="skills"
                      placeholder="Ví dụ: React, Next.js, TypeScript"
                      value={skills}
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
                        <SelectTrigger id="bankName" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800">
                          <SelectItem value="Techcombank">Techcombank</SelectItem>
                          <SelectItem value="Vietcombank">Vietcombank</SelectItem>
                          <SelectItem value="TPBank">TPBank</SelectItem>
                          <SelectItem value="MB Bank">MB Bank</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="bankAcc" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Số tài khoản <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="bankAcc"
                        placeholder="Nhập số tài khoản ngân hàng"
                        value={bankAccount}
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
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-4 text-xs font-semibold"
                >
                  Hủy bỏ
                </Button>
                <Button
                  type="submit"
                  className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 px-6 text-xs"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-500 fill-amber-500" /> Tiếp nhận chính thức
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
                <SelectItem value="Development">Development</SelectItem>
                <SelectItem value="QA & QC">QA & QC</SelectItem>
                <SelectItem value="HR & Admin">HR & Admin</SelectItem>
                <SelectItem value="Business Analyst">Business Analyst</SelectItem>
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
                <SelectItem value="Intern">Intern</SelectItem>
                <SelectItem value="Junior">Junior</SelectItem>
                <SelectItem value="Middle">Middle</SelectItem>
                <SelectItem value="Senior">Senior</SelectItem>
                <SelectItem value="Lead">Lead</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

      </div>

      {/* Employees Grid */}
      {paginatedEmployees.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 animate-in fade-in duration-300">
          {paginatedEmployees.map((emp) => (
            <Card key={emp.id} className="group hover:shadow-md transition-all duration-300 dark:border-zinc-800 dark:bg-zinc-950/40 flex flex-col justify-between">
              <CardHeader className="p-6 pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-14 w-14 border-2 border-zinc-100 group-hover:border-zinc-200 dark:border-zinc-800 transition-all duration-300">
                      <AvatarImage src={emp.avatar} alt={emp.fullName} />
                      <AvatarFallback className="bg-zinc-100 font-bold text-lg dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                        {emp.fullName.split(' ').pop()?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="space-y-0.5">
                      <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-amber-500 transition-colors duration-200">{emp.fullName}</CardTitle>
                      <p className="text-xxs text-zinc-400 dark:text-zinc-500 flex items-center gap-1">
                        <Briefcase className="h-3 w-3" /> {emp.role}
                      </p>
                    </div>
                  </div>
                  <Badge className="bg-zinc-100 text-zinc-700 hover:bg-zinc-200 border-none shadow-none font-semibold text-[10px] py-0.5 px-2 dark:bg-zinc-900 dark:text-zinc-400 shrink-0">
                    {emp.level}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-6 pt-0 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-2 border-t border-zinc-100 dark:border-zinc-900/60 pt-3 text-xs">
                  <div className="flex items-center text-zinc-500 dark:text-zinc-400 gap-2">
                    <Building className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                    <span>Phòng ban: <strong className="font-semibold text-zinc-700 dark:text-zinc-300">{emp.department}</strong></span>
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
                    {emp.skills.slice(0, 3).map((skill, idx) => (
                      <Badge key={idx} variant="outline" className="text-[9px] py-0 px-1.5 border-zinc-200 dark:border-zinc-800 text-zinc-500 font-medium">
                        {skill}
                      </Badge>
                    ))}
                    {emp.skills.length > 3 && (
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
          ))}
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
        totalItems={filteredEmployees.length}
        currentPage={currentPage}
        itemsPerPage={itemsPerPage}
        onPageChange={setCurrentPage}
        onItemsPerPageChange={setItemsPerPage}
        itemName="nhân sự"
      />

      {/* Detail Dialog - Footer close button REMOVED as requested */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 dark:bg-zinc-950 p-6">
          {selectedEmp && (
            <div>
              <DialogHeader className="flex flex-row items-center gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-900/60">
                <Avatar className="h-16 w-16 border-2 border-zinc-100 dark:border-zinc-800">
                  <AvatarImage src={selectedEmp.avatar} alt={selectedEmp.fullName} />
                  <AvatarFallback className="bg-zinc-100 font-bold text-lg dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                    {selectedEmp.fullName.split(' ').pop()?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-0.5">
                  <DialogTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{selectedEmp.fullName}</DialogTitle>
                  <p className="text-xxs text-zinc-400 dark:text-zinc-500 font-medium">{selectedEmp.level} • {selectedEmp.role}</p>
                  <p className="text-xxxxs text-zinc-400/80 font-mono mt-0.5">{selectedEmp.id}</p>
                </div>
              </DialogHeader>

              <div className="py-6 space-y-5 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1 tracking-wider">
                      <Shield className="h-3.5 w-3.5 text-zinc-400" /> Số định danh (CCCD)
                    </span>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-300 font-mono tracking-wider">{selectedEmp.nationalId}</span>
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
                    {selectedEmp.skills.map((skill, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xxs px-2.5 py-0.5 border-none shadow-none font-semibold text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
