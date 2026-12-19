'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Ticket as TicketIcon, Paperclip, Send } from 'lucide-react';
import { toast } from 'sonner';
import { useDemoLockdown } from '@/hooks/use-demo-lockdown';
import { employeeService } from '@/services/hrm';
import { ticketService, type CreateTicketRequest } from '@/services/ticket';
import { useI18n } from '@/lib/i18n';

interface CreateTicketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

export function CreateTicketDialog({ open, onOpenChange, onCreated }: CreateTicketDialogProps) {
  const { t } = useI18n();
  const { currentRole } = useAuth();
  const { locked } = useDemoLockdown();
  const isAdmin = currentRole === 'ADMIN';

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<'HARDWARE' | 'SOFTWARE' | 'ACCESS_REQUEST' | 'ACCOUNT_REQUEST' | 'EQUIPMENT' | 'OTHER' | 'CLIENT_REQUEST'>('SOFTWARE');
  const [newPriority, setNewPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [newDescription, setNewDescription] = useState('');
  const [newAssignee, setNewAssignee] = useState('UNASSIGNED');

  // Account Request form states
  const [accountAction, setAccountAction] = useState<'CREATE' | 'LOCK'>('CREATE');
  const [targetFullName, setTargetFullName] = useState('');
  const [targetEmail, setTargetEmail] = useState('');
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [targetSystemRole, setTargetSystemRole] = useState('DEVELOPER');
  const [targetLevel, setTargetLevel] = useState('Junior Developer');
  const [targetUserId, setTargetUserId] = useState('');
  // Submitting state
  const [isSubmitting, setIsSubmitting] = useState(false);

  // File upload states
  const [uploadedFileUrl, setUploadedFileUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const queryClient = useQueryClient();
  const { data: employeesData } = useQuery({
    queryKey: queryKeys.tickets.employeeOptions,
    queryFn: () => employeeService.getEmployees(undefined, undefined, undefined, 0, 100),
    enabled: open,
  });
  const employeesList = useMemo(
    () => (employeesData?.content || []).map((e) => ({ id: e.id, fullName: e.fullName })),
    [employeesData],
  );
  const createTicket = useMutation({
    mutationFn: ticketService.createTicket,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.tickets.all }),
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Giới hạn dung lượng client-side (10MB)
    const maxSizeBytes = 10 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      toast.error(t('tickets.theFileSizeMust'));
      return;
    }

    // Giới hạn định dạng file
    const allowedExtensions = [
      'jpg', 'jpeg', 'png', 'gif', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'rar', '7z', 'txt'
    ];
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !allowedExtensions.includes(extension)) {
      toast.error(t('tickets.unsupportedFileFormatOnly'));
      return;
    }

    try {
      setIsUploadingFile(true);
      const res = await ticketService.uploadFile(file);
      setUploadedFileUrl(res.fileUrl);
      setUploadedFileName(res.fileName);
      toast.success(t('tickets.fileUploadedSuccessfully', { fileName: res.fileName }));
    } catch (err) {
      console.error(err);
      toast.error(t('tickets.fileUploadFailed'));
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    
    let title = newTitle.trim();
    let desc = newDescription.trim();

    if (newCategory === 'ACCOUNT_REQUEST') {
      if (accountAction === 'CREATE') {
        if (!targetFullName.trim() || !targetEmail.trim()) {
          toast.error(t('tickets.pleaseEnterTheFull'));
          return;
        }
        if (!title) {
          title = `Yêu cầu cấp tài khoản cho nhân sự ${targetFullName}`;
        }
        if (!desc) {
          desc = `Yêu cầu khởi tạo tài khoản ERP cho nhân sự mới:\n- Họ và tên: ${targetFullName}\n- Email: ${targetEmail}\n- Chức danh chuyên môn: ${targetRole}\n- Vai trò hệ thống: ${targetSystemRole}\n- Cấp bậc: ${targetLevel}`;
        }
      } else {
        if (!targetUserId) {
          toast.error(t('tickets.pleaseSelectTheEmployee'));
          return;
        }
        const targetEmp = employeesList.find(e => e.id === targetUserId);
        const empName = targetEmp ? targetEmp.fullName : targetUserId;
        if (!title) {
          title = `Yêu cầu khóa tài khoản của nhân sự ${empName}`;
        }
        if (!desc) {
          desc = `Yêu cầu khóa quyền truy cập hệ thống ERP của nhân viên:\n- Họ và tên: ${empName}\n- Mã nhân sự: ${targetUserId}`;
        }
      }
    } else {
      if (!title || !desc) {
        toast.error(t('tickets.pleaseEnterTheTitle'));
        return;
      }
    }

    try {
      setIsSubmitting(true);
      
      const payload: CreateTicketRequest = {
        title,
        description: desc,
        category: newCategory,
        priority: newPriority,
        fileUrl: uploadedFileUrl || undefined,
        fileName: uploadedFileName || undefined,
      };

      if (newCategory === 'ACCOUNT_REQUEST') {
        payload.accountAction = accountAction;
        payload.targetFullName = accountAction === 'CREATE' ? targetFullName.trim() : (employeesList.find(e => e.id === targetUserId)?.fullName || '');
        payload.targetEmail = accountAction === 'CREATE' ? targetEmail.trim() : undefined;
        payload.targetRole = accountAction === 'CREATE' ? targetRole : undefined;
        payload.targetSystemRole = accountAction === 'CREATE' ? targetSystemRole : undefined;
        payload.targetLevel = accountAction === 'CREATE' ? targetLevel : undefined;
        payload.targetUserId = accountAction === 'LOCK' ? targetUserId : undefined;
      }

      const res = await createTicket.mutateAsync(payload);
      
      setNewTitle('');
      setNewCategory('SOFTWARE');
      setNewPriority('MEDIUM');
      setNewDescription('');
      setNewAssignee('UNASSIGNED');
      setTargetFullName('');
      setTargetEmail('');
      setTargetUserId('');
      setUploadedFileUrl('');
      setUploadedFileName('');
      onOpenChange(false);

      toast.success(t('tickets.ticketCreatedSuccessfullyAdministrators', { id: res.id }));
      onCreated();
    } catch (err) {
      // Error is already toasted by apiFetch
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-3xl dark:bg-zinc-950 dark:border-zinc-900 rounded-2xl p-6 shadow-2xl border-zinc-800">
          <form onSubmit={handleCreateTicket}>
            <DialogHeader className="mb-4">
              <DialogTitle className="text-base font-extrabold text-zinc-100 flex items-center gap-2">
                <TicketIcon className="h-4.5 w-4.5 text-indigo-400" />
                {t('tickets.createNewRequestCreate')}
              </DialogTitle>
              <DialogDescription className="text-xxs text-zinc-400">
                {t('tickets.describeTheContentIn')}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="tTitle" className="text-xs font-semibold text-zinc-300">{t('tickets.requestTicketTitle')}</Label>
                <Input
                  id="tTitle"
                  placeholder={t('tickets.eGRequestA')}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full focus-visible:ring-1 focus-visible:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="tCategory" className="text-xs font-semibold text-zinc-300">{t('tickets.requestCategory')}</Label>
                  <Select 
                    value={newCategory} 
                    onValueChange={(val) => setNewCategory(val as typeof newCategory)}
                  >
                    <SelectTrigger id="tCategory" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800 w-[var(--radix-select-trigger-width)]">
                      <SelectItem value="HARDWARE">{t('tickets.hardwareErrorMonitorPc')}</SelectItem>
                      <SelectItem value="SOFTWARE">{t('tickets.softwareErrorOsDocker')}</SelectItem>
                      <SelectItem value="ACCESS_REQUEST">{t('tickets.systemAccessPermission')}</SelectItem>
                      {!locked && <SelectItem value="ACCOUNT_REQUEST">{t('tickets.accountsPermissionsCreateLock')}</SelectItem>}
                      <SelectItem value="EQUIPMENT">{t('tickets.officeEquipmentRegistration')}</SelectItem>
                      <SelectItem value="CLIENT_REQUEST">{t('tickets.customerRequestServiceDesk')}</SelectItem>
                      <SelectItem value="OTHER">{t('tickets.otherBusinessIssue')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tPriority" className="text-xs font-semibold text-zinc-300">{t('common.priority')}</Label>
                  <Select 
                    value={newPriority} 
                    onValueChange={(val) => setNewPriority(val as typeof newPriority)}
                  >
                    <SelectTrigger id="tPriority" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800 w-[var(--radix-select-trigger-width)]">
                      <SelectItem value="LOW">{t('tickets.lowHandleWhenFree')}</SelectItem>
                      <SelectItem value="MEDIUM">{t('tickets.mediumNormal')}</SelectItem>
                      <SelectItem value="HIGH">{t('tickets.highDisruptsPersonalWork')}</SelectItem>
                      <SelectItem value="URGENT">{t('tickets.criticalMajorSystemDisruption')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {isAdmin && (
                <div className="space-y-2">
                  <Label htmlFor="tAssign" className="text-xs font-semibold text-zinc-300">{t('tickets.assignHandlerAdminOnly')}</Label>
                  <Select value={newAssignee} onValueChange={setNewAssignee}>
                    <SelectTrigger id="tAssign" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800 w-[var(--radix-select-trigger-width)]">
                      <SelectItem value="UNASSIGNED">{t('tickets.unassignedHandlerToBe')}</SelectItem>
                      <SelectItem value="MINH">{t('tickets.phamVanMinhSupport')}</SelectItem>
                      <SelectItem value="NAM">{t('tickets.nguyenHoangNamSystem')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {newCategory === 'ACCOUNT_REQUEST' && (
                <div className="space-y-4 p-4 bg-zinc-900/30 border border-zinc-900 rounded-2xl animate-in slide-in-from-top-2 duration-200">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-zinc-300">{t('tickets.requestedAction')}</Label>
                    <Select value={accountAction} onValueChange={(val: 'CREATE' | 'LOCK') => setAccountAction(val)}>
                      <SelectTrigger className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800 w-[var(--radix-select-trigger-width)]">
                        <SelectItem value="CREATE">{t('tickets.createANewEmployee')}</SelectItem>
                        <SelectItem value="LOCK">{t('tickets.lockAnExistingEmployee')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {accountAction === 'CREATE' ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="targetName" className="text-xs font-semibold text-zinc-300">{t('tickets.newEmployeeFullName')} <span className="text-rose-500">*</span></Label>
                          <Input
                            id="targetName"
                            placeholder={t('common.johnSmith')}
                            value={targetFullName}
                            onChange={(e) => setTargetFullName(e.target.value)}
                            className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="targetEmail" className="text-xs font-semibold text-zinc-300">{t('tickets.emailToReceiveInformation')} <span className="text-rose-500">*</span></Label>
                          <Input
                            id="targetEmail"
                            type="email"
                            placeholder="a.nguyen@hdung7903.id.vn"
                            value={targetEmail}
                            onChange={(e) => setTargetEmail(e.target.value)}
                            className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="targetRole" className="text-xs font-semibold text-zinc-300">{t('tickets.positionTitle')}</Label>
                          <Input
                            id="targetRole"
                            placeholder={t('common.eGFrontendDeveloper')}
                            value={targetRole}
                            onChange={(e) => setTargetRole(e.target.value)}
                            className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-zinc-300">{t('tickets.systemRole')}</Label>
                          <Select value={targetSystemRole} onValueChange={setTargetSystemRole}>
                            <SelectTrigger className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800 w-[var(--radix-select-trigger-width)]">
                              <SelectItem value="DEVELOPER">{t('tickets.developerEmployee')}</SelectItem>
                              <SelectItem value="PROJECT_MANAGER">{t('tickets.projectManagerProjectManager')}</SelectItem>
                              <SelectItem value="HR_MANAGER">{t('tickets.hrManagerHrManager')}</SelectItem>
                              <SelectItem value="ADMIN">{t('tickets.adminSystemAdministrator')}</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-zinc-300">{t('common.level')}</Label>
                          <Select value={targetLevel} onValueChange={setTargetLevel}>
                            <SelectTrigger className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800 w-[var(--radix-select-trigger-width)]">
                              <SelectItem value="Director">Director</SelectItem>
                              <SelectItem value="HR Manager">HR Manager</SelectItem>
                              <SelectItem value="Technical Leader">Technical Leader</SelectItem>
                              <SelectItem value="Middle Developer">Middle Developer</SelectItem>
                              <SelectItem value="Junior Developer">Junior Developer</SelectItem>
                              <SelectItem value="Intern">Intern</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-zinc-300">{t('tickets.selectTheEmployeeWhose')} <span className="text-rose-500">*</span></Label>
                      <Select value={targetUserId} onValueChange={setTargetUserId}>
                        <SelectTrigger className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                          <SelectValue placeholder={t('common.selectEmployee')} />
                        </SelectTrigger>
                        <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800 w-[var(--radix-select-trigger-width)]">
                          {employeesList.map((emp) => (
                            <SelectItem key={emp.id} value={emp.id}>{emp.fullName} ({emp.id})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="tDesc" className="text-xs font-semibold text-zinc-300">{t('tickets.detailedDescription')}</Label>
                <Textarea
                  id="tDesc"
                  placeholder={t('tickets.describeYourRequestIn')}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs min-h-[100px] focus-visible:ring-1 focus-visible:ring-indigo-500"
                />
              </div>

              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept=".jpg,.jpeg,.png,.gif,.pdf,.doc,.docx,.xls,.xlsx,.zip,.rar,.7z,.txt"
              />

              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border border-dashed border-zinc-800 p-4 rounded-xl flex items-center justify-center gap-2 text-xxs text-zinc-500 cursor-pointer hover:bg-zinc-900/30 hover:border-zinc-700 transition-all"
              >
                <Paperclip className="h-3.5 w-3.5 text-zinc-400" />
                {isUploadingFile ? (
                  <span className="animate-pulse text-indigo-400 font-bold">{t('tickets.uploadingTheFileTo')}</span>
                ) : uploadedFileName ? (
                  <span className="text-emerald-400 font-bold">{t('tickets.attachedFile', { name: uploadedFileName })}</span>
                ) : (
                  <span>{t('tickets.dragAndDropOr')}</span>
                )}
              </div>
            </div>

            <DialogFooter className="mt-6 flex justify-end gap-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
                className="rounded-xl px-4 py-2.5 text-xs border-zinc-800"
              >
                {t('common.cancel2')}
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-600 px-5 py-2.5 text-xs font-bold gap-1.5"
              >
                {isSubmitting ? (
                  <>{t('tickets.sending')}</>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" /> {t('tickets.submitRequestTicket')}
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
  );
}
