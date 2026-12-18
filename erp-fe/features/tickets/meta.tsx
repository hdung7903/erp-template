import React from 'react';
import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';

/** Labels and Tailwind colours of ticket categories, priorities and statuses. */
export const categoryMeta = {
  HARDWARE: { label: 'Phần cứng', color: 'bg-rose-500/15 border-rose-500/35 text-rose-400 dark:bg-rose-950/40' },
  SOFTWARE: { label: 'Phần mềm', color: 'bg-indigo-500/15 border-indigo-500/35 text-indigo-400 dark:bg-indigo-950/40' },
  ACCESS_REQUEST: { label: 'Quyền truy cập', color: 'bg-violet-500/15 border-violet-500/35 text-violet-400 dark:bg-violet-950/40' },
  ACCOUNT_REQUEST: { label: 'Tài khoản & Phân quyền', color: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400 dark:bg-emerald-950/40' },
  EQUIPMENT: { label: 'Thiết bị văn phòng', color: 'bg-amber-500/15 border-amber-500/35 text-amber-400 dark:bg-amber-950/40' },
  CLIENT_REQUEST: { label: 'Service desk (Khách hàng)', color: 'bg-sky-500/15 border-sky-500/35 text-sky-400 dark:bg-sky-950/40' },
  OTHER: { label: 'Yêu cầu khác', color: 'bg-zinc-500/15 border-zinc-500/35 text-zinc-400 dark:bg-zinc-950/40' },
};

export const priorityMeta = {
  LOW: { label: 'Thấp', color: 'bg-zinc-900/50 text-zinc-400 border-zinc-800/80' },
  MEDIUM: { label: 'Trung bình', color: 'bg-blue-950/30 text-blue-400 border-blue-900/50' },
  HIGH: { label: 'Cao', color: 'bg-amber-950/40 text-amber-400 border-amber-900/50' },
  URGENT: { label: 'Khẩn cấp', color: 'bg-rose-950/50 text-rose-400 border-rose-900/50 animate-pulse' },
};

export const statusMeta = {
  NEW: { label: 'Mới tiếp nhận', color: 'bg-blue-500/10 border-blue-500/30 text-blue-400', icon: <AlertCircle className="h-3.5 w-3.5" /> },
  IN_PROGRESS: { label: 'Đang xử lý', color: 'bg-amber-500/10 border-amber-500/30 text-amber-400', icon: <Clock className="h-3.5 w-3.5" /> },
  RESOLVED: { label: 'Đã giải quyết', color: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400', icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  CLOSED: { label: 'Đã đóng', color: 'bg-zinc-500/10 border-zinc-500/30 text-zinc-400', icon: <XCircle className="h-3.5 w-3.5" /> },
};
