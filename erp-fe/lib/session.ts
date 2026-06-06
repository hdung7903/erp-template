'use client';

/**
 * Client helpers to sync the httpOnly session cookie (used by Next.js middleware
 * for server-side route protection) with the localStorage auth state.
 * These call same-origin Next route handlers (/api/session).
 */

export async function setSessionCookie(token: string): Promise<void> {
  if (!token) return;
  try {
    await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
  } catch (e) {
    console.error('Không thể thiết lập cookie phiên đăng nhập', e);
  }
}

export async function clearSessionCookie(): Promise<void> {
  try {
    await fetch('/api/session', { method: 'DELETE' });
  } catch (e) {
    console.error('Không thể xóa cookie phiên đăng nhập', e);
  }
}
