'use client';

import React, { useState, useEffect } from 'react';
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

interface CreateTicketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

export function CreateTicketDialog({ open, onOpenChange, onCreated }: CreateTicketDialogProps) {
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
  const [employeesList, setEmployeesList] = useState<{ id: string; fullName: string }[]>([]);
  // Submitting state
  const [isSubmitting, setIsSubmitting] = useState(false);

  // File upload states
  const [uploadedFileUrl, setUploadedFileUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    employeeService.getEmployees(undefined, undefined, undefined, 0, 100)
      .then((res) => setEmployeesList((res.content || []).map((e) => ({ id: e.id, fullName: e.fullName }))))
      .catch((error) => console.error('Không thể tải danh sách nhân viên', error));
  }, [open]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Giới hạn dung lượng client-side (10MB)
    const maxSizeBytes = 10 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      toast.error('Kích thước tệp tin không được vượt quá 10MB.');
      return;
    }

    // Giới hạn định dạng file
    const allowedExtensions = [
      'jpg', 'jpeg', 'png', 'gif', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'rar', '7z', 'txt'
    ];
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !allowedExtensions.includes(extension)) {
      toast.error('Định dạng tệp tin không được hỗ trợ. Chỉ nhận ảnh, tài liệu hoặc file nén.');
      return;
    }

    try {
      setIsUploadingFile(true);
      const res = await ticketService.uploadFile(file);
      setUploadedFileUrl(res.fileUrl);
      setUploadedFileName(res.fileName);
      toast.success(`Tải lên tệp ${res.fileName} thành công!`);
    } catch (err) {
      console.error(err);
      toast.error('Tải lên tệp tin thất bại.');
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
          toast.error('Vui lòng điền đầy đủ họ tên và email của nhân sự mới.');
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
          toast.error('Vui lòng chọn nhân sự cần khóa tài khoản.');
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
        toast.error('Vui lòng điền đầy đủ tiêu đề và mô tả chi tiết lỗi.');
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

      const res = await ticketService.createTicket(payload);
      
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

      toast.success(`Khởi tạo Ticket ${res.id} thành công! Quản trị viên đã được thông báo.`);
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
                Khởi tạo Yêu cầu mới (Create Enterprise Ticket)
              </DialogTitle>
              <DialogDescription className="text-xxs text-zinc-400">
                Hãy mô tả chi tiết nội dung hoặc chọn phân loại phù hợp để bộ phận chuyên trách tiếp nhận xử lý nhanh nhất.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="tTitle" className="text-xs font-semibold text-zinc-300">Tiêu đề yêu cầu / Ticket</Label>
                <Input
                  id="tTitle"
                  placeholder="Ví dụ: Yêu cầu cấp tài khoản nhân sự mới / Đăng ký văn phòng phẩm"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full focus-visible:ring-1 focus-visible:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="tCategory" className="text-xs font-semibold text-zinc-300">Phân loại yêu cầu</Label>
                  <Select 
                    value={newCategory} 
                    onValueChange={(val) => setNewCategory(val as typeof newCategory)}
                  >
                    <SelectTrigger id="tCategory" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800 w-[var(--radix-select-trigger-width)]">
                      <SelectItem value="HARDWARE">Lỗi phần cứng (Màn hình, PC, dây cáp)</SelectItem>
                      <SelectItem value="SOFTWARE">Lỗi phần mềm (Hệ điều hành, Docker, VPN)</SelectItem>
                      <SelectItem value="ACCESS_REQUEST">Cấp quyền truy cập hệ thống</SelectItem>
                      {!locked && <SelectItem value="ACCOUNT_REQUEST">Tài khoản & Phân quyền (Yêu cầu Tạo/Khóa)</SelectItem>}
                      <SelectItem value="EQUIPMENT">Đăng ký thiết bị văn phòng</SelectItem>
                      <SelectItem value="CLIENT_REQUEST">Yêu cầu từ khách hàng (Service desk)</SelectItem>
                      <SelectItem value="OTHER">Lỗi nghiệp vụ khác</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tPriority" className="text-xs font-semibold text-zinc-300">Độ ưu tiên</Label>
                  <Select 
                    value={newPriority} 
                    onValueChange={(val) => setNewPriority(val as typeof newPriority)}
                  >
                    <SelectTrigger id="tPriority" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800 w-[var(--radix-select-trigger-width)]">
                      <SelectItem value="LOW">Thấp (Xử lý khi rảnh)</SelectItem>
                      <SelectItem value="MEDIUM">Trung bình (Bình thường)</SelectItem>
                      <SelectItem value="HIGH">Cao (Gián đoạn công việc cá nhân)</SelectItem>
                      <SelectItem value="URGENT">Khẩn cấp (Gián đoạn hệ thống lớn)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {isAdmin && (
                <div className="space-y-2">
                  <Label htmlFor="tAssign" className="text-xs font-semibold text-zinc-300">Chỉ định người phụ trách xử lý (Admin Only)</Label>
                  <Select value={newAssignee} onValueChange={setNewAssignee}>
                    <SelectTrigger id="tAssign" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800 w-[var(--radix-select-trigger-width)]">
                      <SelectItem value="UNASSIGNED">Chưa phân công (Người phụ trách tiếp nhận sau)</SelectItem>
                      <SelectItem value="MINH">Phạm Văn Minh (Support Specialist)</SelectItem>
                      <SelectItem value="NAM">Nguyễn Hoàng Nam (System Admin)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {newCategory === 'ACCOUNT_REQUEST' && (
                <div className="space-y-4 p-4 bg-zinc-900/30 border border-zinc-900 rounded-2xl animate-in slide-in-from-top-2 duration-200">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-zinc-300">Hành động yêu cầu</Label>
                    <Select value={accountAction} onValueChange={(val: 'CREATE' | 'LOCK') => setAccountAction(val)}>
                      <SelectTrigger className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800 w-[var(--radix-select-trigger-width)]">
                        <SelectItem value="CREATE">Tạo mới tài khoản nhân viên</SelectItem>
                        <SelectItem value="LOCK">Khóa tài khoản nhân viên hiện tại</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {accountAction === 'CREATE' ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="targetName" className="text-xs font-semibold text-zinc-300">Họ và tên nhân sự mới <span className="text-rose-500">*</span></Label>
                          <Input
                            id="targetName"
                            placeholder="Nguyễn Văn A"
                            value={targetFullName}
                            onChange={(e) => setTargetFullName(e.target.value)}
                            className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="targetEmail" className="text-xs font-semibold text-zinc-300">Email nhận thông tin <span className="text-rose-500">*</span></Label>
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
                          <Label htmlFor="targetRole" className="text-xs font-semibold text-zinc-300">Chức vụ / Chức danh</Label>
                          <Input
                            id="targetRole"
                            placeholder="Ví dụ: Frontend Developer"
                            value={targetRole}
                            onChange={(e) => setTargetRole(e.target.value)}
                            className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-zinc-300">Vai trò hệ thống</Label>
                          <Select value={targetSystemRole} onValueChange={setTargetSystemRole}>
                            <SelectTrigger className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent position="popper" className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800 w-[var(--radix-select-trigger-width)]">
                              <SelectItem value="DEVELOPER">DEVELOPER (Nhân viên)</SelectItem>
                              <SelectItem value="PROJECT_MANAGER">PROJECT_MANAGER (Quản lý dự án)</SelectItem>
                              <SelectItem value="HR_MANAGER">HR_MANAGER (Quản lý nhân sự)</SelectItem>
                              <SelectItem value="ADMIN">ADMIN (Quản trị hệ thống)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-zinc-300">Cấp bậc</Label>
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
                      <Label className="text-xs font-semibold text-zinc-300">Chọn nhân sự cần khóa tài khoản <span className="text-rose-500">*</span></Label>
                      <Select value={targetUserId} onValueChange={setTargetUserId}>
                        <SelectTrigger className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs w-full">
                          <SelectValue placeholder="Chọn nhân viên..." />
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
                <Label htmlFor="tDesc" className="text-xs font-semibold text-zinc-300">Mô tả nội dung chi tiết</Label>
                <Textarea
                  id="tDesc"
                  placeholder="Mô tả cụ thể nội dung yêu cầu của bạn, cung cấp các thông tin liên quan hoặc các tài liệu hướng dẫn đính kèm..."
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
                  <span className="animate-pulse text-indigo-400 font-bold">Đang tải tệp tin lên hệ thống...</span>
                ) : uploadedFileName ? (
                  <span className="text-emerald-400 font-bold">Đã đính kèm: {uploadedFileName} (Nhấn để chọn lại)</span>
                ) : (
                  <span>Kéo thả hoặc nhấn để chọn tệp tin đính kèm (Hình ảnh, tài liệu, file cấu hình)</span>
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
                Hủy bỏ
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-600 px-5 py-2.5 text-xs font-bold gap-1.5"
              >
                {isSubmitting ? (
                  <>Đang gửi...</>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" /> Gửi yêu cầu / Ticket
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
  );
}
