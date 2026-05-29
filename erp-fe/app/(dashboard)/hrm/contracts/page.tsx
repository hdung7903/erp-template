'use client';

import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { DataTable } from '@/components/shared/data-table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { FileText, Plus, AlertTriangle, Calendar, CreditCard, Shield, Send, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';

interface ContractItem {
  id: string;
  contractCode: string;
  employeeName: string;
  contractType: 'PROBATION' | 'FIXED_TERM' | 'PERMANENT';
  startDate: string;
  endDate: string;
  basicSalary: number;
  allowance: number;
  status: 'ACTIVE' | 'EXPIRED' | 'TERMINATED';
  insurance: boolean;
}

export default function ContractsPage() {
  const { hasPermission } = useAuth();
  
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'ALL' | 'ACTIVE' | 'EXPIRING' | 'EXPIRED'>('ALL');

  // Form States
  const [employeeName, setEmployeeName] = useState('');
  const [contractCode, setContractCode] = useState('');
  const [contractType, setContractType] = useState<'PROBATION' | 'FIXED_TERM' | 'PERMANENT'>('FIXED_TERM');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [basicSalary, setBasicSalary] = useState('20000000');
  const [allowance, setAllowance] = useState('2000000');
  const [insurance, setInsurance] = useState('YES');

  const [contracts, setContracts] = useState<ContractItem[]>([
    {
      id: 'CON-001',
      contractCode: 'HDLD/2024/0315',
      employeeName: 'Trần Thị Bích',
      contractType: 'PERMANENT',
      startDate: '2024-03-15',
      endDate: 'Vô thời hạn',
      basicSalary: 30000000,
      allowance: 3000000,
      status: 'ACTIVE',
      insurance: true,
    },
    {
      id: 'CON-002',
      contractCode: 'HDLD/2025/0110',
      employeeName: 'Phạm Văn Minh',
      contractType: 'FIXED_TERM',
      startDate: '2025-01-10',
      endDate: '2026-06-10', // Expiring in less than 30 days! Current mock date is 2026-05-29
      basicSalary: 22000000,
      allowance: 2000000,
      status: 'ACTIVE',
      insurance: true,
    },
    {
      id: 'CON-003',
      contractCode: 'HDTV/2026/0501',
      employeeName: 'Nguyễn Hoàng Nam',
      contractType: 'PROBATION',
      startDate: '2026-05-01',
      endDate: '2026-07-01',
      basicSalary: 12000000,
      allowance: 1000000,
      status: 'ACTIVE',
      insurance: false,
    },
    {
      id: 'CON-004',
      contractCode: 'HDLD/2023/0801',
      employeeName: 'Lê Hoàng Hải',
      contractType: 'FIXED_TERM',
      startDate: '2023-08-01',
      endDate: '2025-08-01',
      basicSalary: 28000000,
      allowance: 250000,
      status: 'EXPIRED',
      insurance: true,
    },
  ]);

  const handleCreateContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeName || !contractCode || !startDate) {
      toast.error('Vui lòng điền đầy đủ các thông tin bắt buộc.');
      return;
    }

    const basicNum = parseFloat(basicSalary);
    const allowanceNum = parseFloat(allowance);

    const newCon: ContractItem = {
      id: `CON-${Math.floor(100 + Math.random() * 900)}`,
      contractCode,
      employeeName,
      contractType,
      startDate,
      endDate: contractType === 'PERMANENT' ? 'Vô thời hạn' : endDate || '2027-06-01',
      basicSalary: isNaN(basicNum) ? 15000000 : basicNum,
      allowance: isNaN(allowanceNum) ? 1500000 : allowanceNum,
      status: 'ACTIVE',
      insurance: insurance === 'YES',
    };

    setContracts((prev) => [newCon, ...prev]);
    setOpen(false);
    toast.success(`Khởi tạo hợp đồng lao động ${contractCode} cho ${employeeName} thành công.`);

    // Reset Form
    setEmployeeName('');
    setContractCode('');
    setStartDate('');
    setEndDate('');
    setBasicSalary('20000000');
    setAllowance('2000000');
  };

  const getContractTypeLabel = (type: ContractItem['contractType']) => {
    switch (type) {
      case 'PERMANENT':
        return <Badge className="bg-purple-50 text-purple-700 hover:bg-purple-50 dark:bg-purple-950/20 dark:text-purple-400 border-none shadow-none font-semibold">HĐ Không thời hạn</Badge>;
      case 'FIXED_TERM':
        return <Badge className="bg-sky-50 text-sky-700 hover:bg-sky-50 dark:bg-sky-950/20 dark:text-sky-400 border-none shadow-none font-semibold">HĐ Xác định thời hạn</Badge>;
      case 'PROBATION':
        return <Badge className="bg-amber-50 text-amber-700 hover:bg-amber-50 dark:bg-amber-950/20 dark:text-amber-400 border-none shadow-none font-semibold">Hợp đồng Thử việc</Badge>;
    }
  };

  const getStatusBadge = (status: ContractItem['status']) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-none hover:bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <CheckCircle2 className="h-3 w-3 text-emerald-500" /> Đang hiệu lực
          </Badge>
        );
      case 'EXPIRED':
        return (
          <Badge className="bg-zinc-100 text-zinc-600 border border-zinc-200 shadow-none hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800 font-semibold flex items-center gap-1 w-fit py-0.5">
            <XCircle className="h-3 w-3 text-zinc-400" /> Hết hiệu lực
          </Badge>
        );
      case 'TERMINATED':
        return (
          <Badge className="bg-rose-50 text-rose-700 border border-rose-200 shadow-none hover:bg-rose-50 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <XCircle className="h-3 w-3 text-rose-500" /> Đã chấm dứt
          </Badge>
        );
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  // Check if contract is expiring within 30 days (mock date is 2026-05-29)
  const isExpiringSoon = (item: ContractItem) => {
    if (item.status !== 'ACTIVE' || item.contractType === 'PERMANENT') return false;
    const end = new Date(item.endDate);
    const today = new Date('2026-05-29'); // System local time reference
    const diffTime = end.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 && diffDays <= 30;
  };

  const filteredContracts = contracts.filter((c) => {
    if (activeTab === 'ACTIVE') return c.status === 'ACTIVE' && !isExpiringSoon(c);
    if (activeTab === 'EXPIRED') return c.status === 'EXPIRED';
    if (activeTab === 'EXPIRING') return isExpiringSoon(c);
    return true; // ALL
  });

  const columns = [
    {
      header: 'Số Hợp đồng',
      accessorKey: 'contractCode',
      cell: (item: ContractItem) => (
        <div className="flex flex-col space-y-0.5">
          <span className="font-mono font-bold text-zinc-900 dark:text-zinc-50">{item.contractCode}</span>
          <span className="text-[10px] text-zinc-400 font-mono">{item.id}</span>
        </div>
      ),
    },
    {
      header: 'Nhân viên',
      accessorKey: 'employeeName',
      cell: (item: ContractItem) => <span className="font-semibold">{item.employeeName}</span>,
    },
    {
      header: 'Loại Hợp đồng',
      accessorKey: 'contractType',
      cell: (item: ContractItem) => getContractTypeLabel(item.contractType),
    },
    {
      header: 'Thời hạn',
      accessorKey: 'startDate',
      cell: (item: ContractItem) => (
        <span className="text-zinc-600 dark:text-zinc-400 font-medium">
          {item.startDate} → {item.endDate}
        </span>
      ),
    },
    {
      header: 'Lương Cơ bản',
      accessorKey: 'basicSalary',
      cell: (item: ContractItem) => <span className="font-bold">{formatCurrency(item.basicSalary)}</span>,
    },
    {
      header: 'Trạng thái',
      accessorKey: 'status',
      cell: (item: ContractItem) => (
        <div className="flex flex-col gap-1.5">
          {getStatusBadge(item.status)}
          {isExpiringSoon(item) && (
            <Badge className="bg-amber-50 text-amber-700 border border-amber-200 animate-pulse text-[9px] py-0.5 px-1.5 font-bold flex items-center gap-0.5 w-fit">
              <AlertTriangle className="h-2.5 w-2.5" /> Sắp hết hạn (30 ngày)
            </Badge>
          )}
        </div>
      ),
    },
  ];

  const expiringCount = contracts.filter(isExpiringSoon).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Hợp đồng & Lương</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Khởi tạo, lưu trữ và theo dõi các hợp đồng lao động chính thức, phụ cấp bảo hiểm và quỹ lương nhân sự.
          </p>
        </div>

        {/* Add Contract Dialog */}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-2 py-5 px-5 text-xs tracking-wider uppercase">
              <Plus className="h-4 w-4" /> Ký hợp đồng mới
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 dark:bg-zinc-950 p-0 gap-0 max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleCreateContract}>
              <div className="p-6 pb-4 border-b border-zinc-100 dark:border-zinc-900/60">
                <DialogHeader>
                  <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">Khởi tạo Hợp đồng mới</DialogTitle>
                  <DialogDescription className="text-xxs text-zinc-400">
                    Cấu hình các điều khoản lao động, thời hạn hiệu lực, mức lương cơ bản và các chế độ bảo hiểm xã hội (BHXH).
                  </DialogDescription>
                </DialogHeader>
              </div>

              <div className="p-6 space-y-6">
                
                {/* Phân hệ 1: Thông tin nhân sự */}
                <div className="space-y-3">
                  <h4 className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
                    1. Thông tin Pháp lý & Nhân sự
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="empName" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Nhân viên thụ hưởng</Label>
                      <Input
                        id="empName"
                        placeholder="Ví dụ: Nguyễn Văn A"
                        value={employeeName}
                        onChange={(e) => setEmployeeName(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="code" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Số hợp đồng</Label>
                      <Input
                        id="code"
                        placeholder="Ví dụ: HDLD/2026/0123"
                        value={contractCode}
                        onChange={(e) => setContractCode(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Phân hệ 2: Thời hạn hiệu lực */}
                <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                  <h4 className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
                    2. Thời hạn Hiệu lực & Bảo hiểm
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="conType" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Loại Hợp đồng</Label>
                      <Select
                        value={contractType}
                        onValueChange={(val) => setContractType(val as ContractItem['contractType'])}
                      >
                        <SelectTrigger id="conType" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xs">
                          <SelectItem value="PROBATION">Thử việc (2 tháng)</SelectItem>
                          <SelectItem value="FIXED_TERM">Xác định thời hạn (1-2 năm)</SelectItem>
                          <SelectItem value="PERMANENT">Không xác định thời hạn</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cInsurance" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Đóng bảo hiểm xã hội (BHXH)</Label>
                      <Select value={insurance} onValueChange={setInsurance}>
                        <SelectTrigger id="cInsurance" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800 text-xs">
                          <SelectItem value="YES">Có đóng bảo hiểm đầy đủ (10.5% NLĐ + 21.5% NSDLĐ)</SelectItem>
                          <SelectItem value="NO">Không tham gia (Hợp đồng cộng tác/thử việc)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cStart" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Ngày hiệu lực</Label>
                      <Input
                        id="cStart"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cEnd" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Ngày hết hạn</Label>
                      <Input
                        id="cEnd"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        disabled={contractType === 'PERMANENT'}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs disabled:opacity-40"
                      />
                    </div>
                  </div>
                </div>

                {/* Phân hệ 3: Lương */}
                <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                  <h4 className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
                    3. Mức lương cơ bản & Phụ cấp
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="cBasic" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Lương cơ bản (VND)</Label>
                      <Input
                        id="cBasic"
                        type="number"
                        value={basicSalary}
                        onChange={(e) => setBasicSalary(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cAllow" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Phụ cấp bảo hiểm (VND)</Label>
                      <Input
                        id="cAllow"
                        type="number"
                        value={allowance}
                        onChange={(e) => setAllowance(e.target.value)}
                        className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono"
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
                  <Send className="h-3.5 w-3.5" /> Ký kết & Lưu trữ hợp đồng
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Expiration warning banner alert */}
      {expiringCount > 0 && (
        <div className="flex gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4 dark:bg-amber-950/20 dark:border-amber-900/50 animate-in fade-in">
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 animate-pulse" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-amber-800 dark:text-amber-400">Cảnh báo hết hạn hợp đồng!</h4>
            <p className="text-xxs text-amber-700 dark:text-amber-500 leading-normal">
              Có <strong className="font-extrabold">{expiringCount} hợp đồng lao động</strong> sắp hết hạn trong vòng 30 ngày tới. Vui lòng kiểm tra danh sách hợp đồng "Sắp hết hạn" để kịp thời làm thủ tục gia hạn hoặc đàm phán lại.
            </p>
          </div>
        </div>
      )}

      {/* Tabs list filter */}
      <div className="flex gap-2 border-b border-zinc-100 dark:border-zinc-800/80 pb-0.5">
        <button
          onClick={() => setActiveTab('ALL')}
          className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 ${
            activeTab === 'ALL'
              ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
              : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
          }`}
        >
          Tất cả hợp đồng
        </button>
        <button
          onClick={() => setActiveTab('ACTIVE')}
          className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 ${
            activeTab === 'ACTIVE'
              ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
              : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
          }`}
        >
          Đang hiệu lực
        </button>
        <button
          onClick={() => setActiveTab('EXPIRING')}
          className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 relative ${
            activeTab === 'EXPIRING'
              ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
              : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
          }`}
        >
          Sắp hết hạn (30 ngày)
          {expiringCount > 0 && (
            <span className="absolute top-1 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[8px] font-extrabold text-white">
              {expiringCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('EXPIRED')}
          className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 ${
            activeTab === 'EXPIRED'
              ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
              : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
          }`}
        >
          Đã hết hạn
        </button>
      </div>

      {/* Contracts table */}
      <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
        <CardHeader>
          <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">Danh sách Hợp đồng Lao động</CardTitle>
          <CardDescription className="text-xxs text-zinc-400">Xem và lọc tất cả hồ sơ hợp đồng lao động đang được ký kết trên hệ thống.</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={filteredContracts}
            searchKey="employeeName"
            searchPlaceholder="Tìm theo tên nhân sự..."
            pageSize={10}
            itemName="hợp đồng"
          />
        </CardContent>
      </Card>
    </div>
  );
}
