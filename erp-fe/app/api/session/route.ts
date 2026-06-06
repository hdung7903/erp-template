import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const COOKIE_NAME = 'erp_session';

/**
 * Sets an httpOnly session cookie used by the Next.js middleware for server-side
 * route protection. The value is the access token (presence is what the guard checks).
 * The client keeps the token in localStorage for API calls / WebSocket; this cookie
 * is only readable server-side (httpOnly) and cannot be stolen via XSS.
 */
export async function POST(request: Request) {
  let token: string | undefined;
  try {
    const body = await request.json();
    token = body?.token;
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  if (!token) {
    return NextResponse.json({ error: 'Missing token' }, { status: 400 });
  }

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });

  return NextResponse.json({ ok: true });
}

/** Clears the session cookie (logout / expired session). */
export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  return NextResponse.json({ ok: true });
}
