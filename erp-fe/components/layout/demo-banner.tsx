'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkles, X } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';

const SHOW_DEMO = process.env.NEXT_PUBLIC_DEMO_LOGIN !== 'false';
const DISMISS_KEY = 'erp_demo_banner_dismissed';

interface TourStep {
  label: string;
  href: string;
}

const TOURS: Record<string, { title: string; steps: TourStep[] }> = {
  'admin@hdung7903.id.vn': {
    title: 'Admin',
    steps: [
      { label: 'Phân quyền vai trò', href: '/settings' },
      { label: 'Nhân sự', href: '/hrm/employees' },
      { label: 'Dashboard sức khoẻ giao hàng', href: '/dashboard' },
    ],
  },
  'pm@hdung7903.id.vn': {
    title: 'Project Manager',
    steps: [
      { label: 'Sức khoẻ giao hàng', href: '/dashboard' },
      { label: 'Phân bổ nguồn lực', href: '/resources' },
      { label: 'Hợp đồng & doanh thu', href: '/billing' },
      { label: 'Duyệt timesheet', href: '/timesheet' },
    ],
  },
  'dev@hdung7903.id.vn': {
    title: 'Developer',
    steps: [
      { label: 'Việc của tôi', href: '/dashboard' },
      { label: 'Tìm issue', href: '/issues' },
      { label: 'Ghi giờ & nộp timesheet', href: '/timesheet' },
    ],
  },
  'hr@hdung7903.id.vn': {
    title: 'HR',
    steps: [
      { label: 'Nhân viên', href: '/hrm/employees' },
      { label: 'Lịch & nghỉ phép', href: '/calendar' },
    ],
  },
};

/** Shown only on the public demo, for the four built-in demo accounts. */
export function DemoBanner() {
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState(
    () => typeof window !== 'undefined' && sessionStorage.getItem(DISMISS_KEY) === '1',
  );

  const tour = user ? TOURS[user.email] : undefined;
  if (!SHOW_DEMO || !tour || dismissed) return null;

  return (
    <div className="flex items-center gap-3 border-b bg-amber-50 px-4 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      <Sparkles className="h-3.5 w-3.5 shrink-0" />
      <span className="font-semibold">Demo · {tour.title}</span>
      <span className="hidden sm:inline">Dữ liệu được đặt lại định kỳ. Thử:</span>
      <nav className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {tour.steps.map((s, i) => (
          <Link key={s.href + s.label} href={s.href} className="underline underline-offset-2 hover:no-underline">
            {i + 1}. {s.label}
          </Link>
        ))}
      </nav>
      <button
        type="button"
        aria-label="Đóng"
        className="ml-auto rounded p-1 hover:bg-amber-100 dark:hover:bg-amber-900/50"
        onClick={() => {
          sessionStorage.setItem(DISMISS_KEY, '1');
          setDismissed(true);
        }}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
