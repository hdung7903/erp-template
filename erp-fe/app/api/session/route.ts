import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const COOKIE_NAME = 'erp_session';

/**
 * Decodes the JWT payload (base64url) WITHOUT verifying the signature and returns its
 * `exp` (seconds since epoch). The signature is not checked here: the backend validates
 * every API call, so this only rejects malformed or already-expired tokens.
 */
function readExpiry(token: string): number | null {
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((p) => !/^[A-Za-z0-9_-]+$/.test(p))) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return typeof payload?.exp === 'number' && Number.isFinite(payload.exp) ? payload.exp : null;
  } catch {
    return null;
  }
}

/**
 * Sets an httpOnly session cookie used by the Next.js middleware for server-side
 * route protection (a UX guard only; the backend enforces real authorization via JWT).
 * The token must look like a non-expired JWT and the cookie lives as long as the token.
 * Note: the client also keeps the access token in localStorage for API calls / WebSocket,
 * so it is readable by XSS there; this cookie just is not accessible from JS.
 */
export async function POST(request: Request) {
  let token: unknown;
  try {
    const body = await request.json();
    token = body?.token;
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  if (typeof token !== 'string' || !token) {
    return NextResponse.json({ error: 'Missing token' }, { status: 400 });
  }

  const exp = readExpiry(token);
  if (exp === null) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 400 });
  }
  const maxAge = Math.floor(exp - Date.now() / 1000);
  if (maxAge <= 0) {
    return NextResponse.json({ error: 'Token expired' }, { status: 400 });
  }

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge,
  });

  return NextResponse.json({ ok: true });
}

/** Clears the session cookie (logout / expired session). */
export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  return NextResponse.json({ ok: true });
}
