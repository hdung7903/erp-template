'use client';

import { getErrorMessage } from '@/lib/errors';
import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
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
import { Plus, AlertTriangle, Send, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { contractService, employeeService, ContractDto } from '@/services/hrm';
import { useI18n } from '@/lib/i18n';

export default function ContractsPage() {
  const { t } = useI18n();
  
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'ALL' | 'ACTIVE' | 'EXPIRING' | 'EXPIRED'>('ALL');

  // Form States
  const [selectedUserId, setSelectedUserId] = useState('');
  const [contractCode, setContractCode] = useState('');
  const [contractType, setContractType] = useState<'PROBATION' | 'FIXED_TERM' | 'PERMANENT'>('FIXED_TERM');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [basicSalary, setBasicSalary] = useState('20000000');
  const [allowance, setAllowance] = useState('2000000');
  const [insurance, setInsurance] = useState('YES');

  // Backend States
  const [contracts, setContracts] = useState<ContractDto[]>([]);
  const [employeesList, setEmployeesList] = useState<{ id: string; fullName: string }[]>([]);
  const [, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const fetchContracts = async () => {
    try {
      setLoading(true);
      const res = await contractService.getContracts();
      setContracts(res || []);
    } catch (error) {
      toast.error(getErrorMessage(error) || t('contracts.couldNotLoadThe'));
    } finally {
      setLoading(false);
    }
  };

  useAsyncEffect(() => {
    fetchContracts();
  }, []);

  useAsyncEffect(() => {
    const fetchEmployeesList = async () => {
      try {
        const res = await employeeService.getEmployees(undefined, undefined, undefined, 0, 100);
        // Chỉ lấy những nhân sự có trạng thái ACTIVE để ký kết hợp đồng
        setEmployeesList(
          (res.content || [])
            .filter(e => e.status === 'ACTIVE')
            .map(e => ({ id: e.id, fullName: e.fullName }))
        );
      } catch (error) {
        console.error('Không thể tải danh sách nhân viên', error);
      }
    };
    if (open) {
      fetchEmployeesList();
      setErrors({});
    } else {
      setErrors({});
    }
  }, [open]);

  const validateForm = (): boolean => {
    const fieldErrors: Record<string, string> = {};

    if (!selectedUserId) {
      fieldErrors.selectedUserId = t('contracts.pleaseSelectTheBeneficiary');
    }

    if (!contractCode.trim()) {
      fieldErrors.contractCode = t('contracts.pleaseEnterTheContract');
    } else if (!/^[A-Z0-9_/\\-]+$/i.test(contractCode.trim())) {
      fieldErrors.contractCode = t('contracts.theContractNumberMay');
    }

    if (!startDate) {
      fieldErrors.startDate = t('contracts.pleaseSelectTheContract');
    }

    if (contractType !== 'PERMANENT') {
      if (!endDate) {
        fieldErrors.endDate = t('contracts.pleaseSelectTheContract2');
      } else if (startDate && new Date(endDate) <= new Date(startDate)) {
        fieldErrors.endDate = t('contracts.theExpiryDateMust');
      } else if (startDate && endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (contractType === 'PROBATION') {
          // Thử việc tối đa 60 ngày cho nhân viên, hoặc 180 ngày cho quản lý theo Điều 25 BLLĐ.
          if (diffDays > 180) {
            fieldErrors.endDate = t('contracts.theProbationPeriodMust');
          } else if (diffDays < 6) {
            fieldErrors.endDate = t('contracts.theProbationPeriodMust2');
          }
        } else if (contractType === 'FIXED_TERM') {
          // HĐ xác định thời hạn từ 12 đến 36 tháng.
          if (diffDays < 30) {
            fieldErrors.endDate = t('contracts.aFixedTermContract');
          } else if (diffDays > 1096) {
            fieldErrors.endDate = t('contracts.aFixedTermContract2');
          }
        }
      }
    }

    const basicNum = parseFloat(basicSalary);
    if (isNaN(basicNum)) {
      fieldErrors.basicSalary = t('contracts.theBaseSalaryMust');
    } else if (basicNum < 4960000) {
      fieldErrors.basicSalary = t('contracts.theBaseSalaryMust2');
    }

    const allowanceNum = parseFloat(allowance);
    if (isNaN(allowanceNum)) {
      fieldErrors.allowance = t('contracts.theAllowanceMustBe');
    } else if (allowanceNum < 0) {
      fieldErrors.allowance = t('contracts.theAllowanceMustNot');
    }

    setErrors(fieldErrors);
    return Object.keys(fieldErrors).length === 0;
  };

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error(t('contracts.pleaseReviewAndComplete'));
      return;
    }

    const basicNum = parseFloat(basicSalary);
    const allowanceNum = parseFloat(allowance);

    setIsSubmitting(true);
    try {
      await contractService.createContract({
        userId: selectedUserId,
        contractCode,
        contractType,
        startDate,
        endDate: contractType === 'PERMANENT' ? undefined : endDate || undefined,
        basicSalary: isNaN(basicNum) ? 0 : basicNum,
        allowances: JSON.stringify({ mealAllowance: allowanceNum }),
        insuranceInfo: insurance === 'YES' ? t('contracts.fullSocialInsurance') : t('contracts.noInsurance'),
        salaryEffectiveDate: startDate,
      });

      toast.success(t('contracts.employmentContractCreatedSuccessfully', { contractCode }));
      setOpen(false);
      
      // Reset Form
      setSelectedUserId('');
      setContractCode('');
      setStartDate('');
      setEndDate('');
      setBasicSalary('20000000');
      setAllowance('2000000');
      setErrors({});
      
      fetchContracts();
    } catch (error) {
      toast.error(getErrorMessage(error) || t('contracts.errorSigningTheContract'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const getContractTypeLabel = (type: ContractDto['contractType']) => {
    switch (type) {
      case 'PERMANENT':
        return <Badge className="bg-purple-50 text-purple-700 hover:bg-purple-50 dark:bg-purple-950/20 dark:text-purple-400 border-none shadow-none font-semibold">{t('contracts.indefiniteTermContract')}</Badge>;
      case 'FIXED_TERM':
        return <Badge className="bg-sky-50 text-sky-700 hover:bg-sky-50 dark:bg-sky-950/20 dark:text-sky-400 border-none shadow-none font-semibold">{t('contracts.fixedTermContract')}</Badge>;
      case 'PROBATION':
        return <Badge className="bg-amber-50 text-amber-700 hover:bg-amber-50 dark:bg-amber-950/20 dark:text-amber-400 border-none shadow-none font-semibold">{t('contracts.probationContract')}</Badge>;
    }
  };

  const getStatusBadge = (status: ContractDto['status']) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-none hover:bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <CheckCircle2 className="h-3 w-3 text-emerald-500" /> {t('contracts.active')}
          </Badge>
        );
      case 'EXPIRED':
        return (
          <Badge className="bg-zinc-100 text-zinc-600 border border-zinc-200 shadow-none hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800 font-semibold flex items-center gap-1 w-fit py-0.5">
            <XCircle className="h-3 w-3 text-zinc-400" /> {t('contracts.expired')}
          </Badge>
        );
      case 'TERMINATED':
        return (
          <Badge className="bg-rose-50 text-rose-700 border border-rose-200 shadow-none hover:bg-rose-50 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <XCircle className="h-3 w-3 text-rose-500" /> {t('contracts.terminated')}
          </Badge>
        );
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  // Check if contract is expiring within 30 days (mock date is 2026-05-29)
  const isExpiringSoon = (item: ContractDto) => {
    if (item.status !== 'ACTIVE' || item.contractType === 'PERMANENT' || !item.endDate) return false;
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
      header: t('contracts.contractNo'),
      accessorKey: 'contractCode',
      cell: (item: ContractDto) => (
        <div className="flex flex-col space-y-0.5 font-sans">
          <span className="font-mono font-bold text-zinc-900 dark:text-zinc-50">{item.contractCode}</span>
          <span className="text-[10px] text-zinc-400 font-mono">{item.id}</span>
        </div>
      ),
    },
    {
      header: t('demo.hr.employees'),
      accessorKey: 'fullName',
      cell: (item: ContractDto) => <span className="font-semibold">{item.fullName || t('common.notUpdated')}</span>,
    },
    {
      header: t('contracts.contractType'),
      accessorKey: 'contractType',
      cell: (item: ContractDto) => getContractTypeLabel(item.contractType),
    },
    {
      header: t('contracts.term'),
      accessorKey: 'startDate',
      cell: (item: ContractDto) => (
        <span className="text-zinc-600 dark:text-zinc-400 font-medium">
          {item.startDate} → {item.endDate || t('contracts.indefinite')}
        </span>
      ),
    },
    {
      header: t('contracts.baseSalary'),
      accessorKey: 'basicSalary',
      cell: (item: ContractDto) => <span className="font-bold">{formatCurrency(item.basicSalary)}</span>,
    },
    {
      header: t('common.status'),
      accessorKey: 'status',
      cell: (item: ContractDto) => (
        <div className="flex flex-col gap-1.5">
          {getStatusBadge(item.status)}
          {isExpiringSoon(item) && (
            <Badge className="bg-amber-50 text-amber-700 border border-amber-200 animate-pulse text-[9px] py-0.5 px-1.5 font-bold flex items-center gap-0.5 w-fit">
              <AlertTriangle className="h-2.5 w-2.5" /> {t('contracts.expiringSoon30Days')}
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
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{t('nav.contracts')}</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t('contracts.createStoreAndTrack')}
          </p>
        </div>

        {/* Add Contract Dialog */}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-2 py-5 px-5 text-xs tracking-wider uppercase">
              <Plus className="h-4 w-4" /> {t('contracts.signNewContract')}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 dark:bg-zinc-950 p-0 gap-0 max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleCreateContract}>
              <div className="p-6 pb-4 border-b border-zinc-100 dark:border-zinc-900/60">
                <DialogHeader>
                  <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('contracts.createNewContract')}</DialogTitle>
                  <DialogDescription className="text-xxs text-zinc-400">
                    {t('contracts.configureLaborTermsEffective')}
                  </DialogDescription>
                </DialogHeader>
              </div>

              <div className="p-6 space-y-6">
                
                {/* Phân hệ 1: Thông tin nhân sự */}
                <div className="space-y-3">
                  <h4 className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
                    {t('contracts.1LegalPersonnelInformation')}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="empName" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        {t('contracts.beneficiaryEmployee')} <span className="text-rose-500">*</span>
                      </Label>
                      <Select value={selectedUserId} onValueChange={(val) => {
                        setSelectedUserId(val);
                        if (errors.selectedUserId) setErrors(prev => { const copy = { ...prev }; delete copy.selectedUserId; return copy; });
                      }}>
                        <SelectTrigger id="empName" disabled={isSubmitting} className={`w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs ${errors.selectedUserId ? 'border-rose-500 focus:ring-rose-500/20' : ''}`}>
                          <SelectValue placeholder={t('common.selectEmployee')} />
                        </SelectTrigger>
                        <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs z-[100]">
                          {employeesList.map((emp) => (
                            <SelectItem key={emp.id} value={emp.id}>{emp.fullName}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.selectedUserId && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.selectedUserId}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="code" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        {t('contracts.contractNumber')} <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="code"
                        placeholder={t('contracts.eGHdld2026')}
                        value={contractCode}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setContractCode(e.target.value);
                          if (errors.contractCode) setErrors(prev => { const copy = { ...prev }; delete copy.contractCode; return copy; });
                        }}
                        className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono ${errors.contractCode ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                      />
                      {errors.contractCode && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.contractCode}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Phân hệ 2: Thời hạn hiệu lực */}
                <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                  <h4 className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
                    {t('contracts.2EffectivePeriodInsurance')}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="conType" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('contracts.contractType')}</Label>
                      <Select
                        value={contractType}
                        onValueChange={(val) => {
                          setContractType(val as ContractDto['contractType']);
                          if (errors.endDate) setErrors(prev => { const copy = { ...prev }; delete copy.endDate; return copy; });
                        }}
                      >
                        <SelectTrigger id="conType" disabled={isSubmitting} className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs z-[100]">
                          <SelectItem value="PROBATION">{t('contracts.probationUpTo2')}</SelectItem>
                          <SelectItem value="FIXED_TERM">{t('contracts.fixedTerm13')}</SelectItem>
                          <SelectItem value="PERMANENT">{t('contracts.indefiniteTerm')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cInsurance" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('contracts.socialInsuranceSiContributions')}</Label>
                      <Select value={insurance} onValueChange={setInsurance}>
                        <SelectTrigger id="cInsurance" disabled={isSubmitting} className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-800 text-xs z-[100]">
                          <SelectItem value="YES">{t('contracts.fullInsuranceContributions10')}</SelectItem>
                          <SelectItem value="NO">{t('contracts.notEnrolledCollaborationProbation')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cStart" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        {t('common.effectiveDate')} <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="cStart"
                        type="date"
                        value={startDate}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setStartDate(e.target.value);
                          if (errors.startDate) setErrors(prev => { const copy = { ...prev }; delete copy.startDate; return copy; });
                          if (errors.endDate) setErrors(prev => { const copy = { ...prev }; delete copy.endDate; return copy; });
                        }}
                        className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs ${errors.startDate ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                      />
                      {errors.startDate && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.startDate}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cEnd" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        {t('contracts.expiryDate')} {contractType !== 'PERMANENT' && <span className="text-rose-500">*</span>}
                      </Label>
                      <Input
                        id="cEnd"
                        type="date"
                        value={endDate}
                        onChange={(e) => {
                          setEndDate(e.target.value);
                          if (errors.endDate) setErrors(prev => { const copy = { ...prev }; delete copy.endDate; return copy; });
                        }}
                        disabled={isSubmitting || contractType === 'PERMANENT'}
                        className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs disabled:opacity-40 ${errors.endDate ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                      />
                      {errors.endDate && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.endDate}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Phân hệ 3: Chế độ Lương & Phụ cấp */}
                <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-900/60">
                  <h4 className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
                    {t('contracts.3SalaryAllowances')}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="cBasic" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        {t('contracts.baseSalaryVnd')} <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="cBasic"
                        type="number"
                        value={basicSalary}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setBasicSalary(e.target.value);
                          if (errors.basicSalary) setErrors(prev => { const copy = { ...prev }; delete copy.basicSalary; return copy; });
                        }}
                        className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono ${errors.basicSalary ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                      />
                      {errors.basicSalary && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.basicSalary}</p>
                      )}
                      <p className="text-[9px] text-zinc-400">{t('contracts.minimum4960000')}</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cAllow" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('contracts.insuranceAllowanceVnd')}</Label>
                      <Input
                        id="cAllow"
                        type="number"
                        value={allowance}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setAllowance(e.target.value);
                          if (errors.allowance) setErrors(prev => { const copy = { ...prev }; delete copy.allowance; return copy; });
                        }}
                        className={`rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs font-mono ${errors.allowance ? 'border-rose-500 focus-visible:ring-rose-500/20' : ''}`}
                      />
                      {errors.allowance && (
                        <p className="text-[10px] text-rose-500 font-semibold mt-1 animate-in fade-in slide-in-from-top-1 duration-150">{errors.allowance}</p>
                      )}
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
                  {t('common.cancel2')}
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-1.5 px-6 text-xs"
                >
                  <Send className="h-3.5 w-3.5" /> {isSubmitting ? t('contracts.saving') : t('contracts.signStoreContract')}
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
            <h4 className="text-xs font-bold text-amber-800 dark:text-amber-400">{t('contracts.contractExpiryWarning')}</h4>
            <p className="text-xxs text-amber-700 dark:text-amber-500 leading-normal">
              {t('contracts.thereAre')} <strong className="font-extrabold">{t('contracts.employmentContractsCount', { n: expiringCount })}</strong> {t('contracts.expiringWithinTheNext')}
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
          {t('contracts.allContracts')}
        </button>
        <button
          onClick={() => setActiveTab('ACTIVE')}
          className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 ${
            activeTab === 'ACTIVE'
              ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
              : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
          }`}
        >
          {t('contracts.active')}
        </button>
        <button
          onClick={() => setActiveTab('EXPIRING')}
          className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 relative ${
            activeTab === 'EXPIRING'
              ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
              : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
          }`}
        >
          {t('contracts.expiringSoon30Days')}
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
          {t('contracts.expired2')}
        </button>
      </div>

      {/* Contracts table */}
      <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
        <CardHeader>
          <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('contracts.employmentContractList')}</CardTitle>
          <CardDescription className="text-xxs text-zinc-400">{t('contracts.viewAndFilterAll')}</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={filteredContracts}
            searchKey="fullName"
            searchPlaceholder={t('contracts.searchByEmployeeName')}
            pageSize={10}
            itemName={t('contracts.contracts')}
          />
        </CardContent>
      </Card>
    </div>
  );
}
