import { ShieldAlert } from 'lucide-react';

/** Shown instead of a page whose data the current role may not see (direct URL access). */
export function AccessDenied({ what = 'trang này' }: { what?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <ShieldAlert className="h-10 w-10 text-zinc-400" />
      <h2 className="text-lg font-semibold">Bạn không có quyền xem {what}</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        Tài khoản hiện tại chưa được cấp quyền cho mục này. Liên hệ quản trị viên nếu bạn cần truy cập.
      </p>
    </div>
  );
}
