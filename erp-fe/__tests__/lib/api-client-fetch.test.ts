import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn(), info: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

import { apiFetch, apiDownload, ApiError } from '@/lib/api-client';

const json = (body: unknown, status = 200, type = 'application/json') =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': type } });

let fetchMock: ReturnType<typeof vi.fn>;
const assign = { href: '' };

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  localStorage.clear();
  toast.error.mockClear();
  assign.href = '';
  vi.stubGlobal('location', {
    get href() { return assign.href; },
    set href(v: string) { assign.href = v; },
    pathname: '/dashboard',
    reload: vi.fn(),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('apiFetch request building', () => {
  it('builds query params, skipping undefined, and adds bearer token + JSON header', async () => {
    localStorage.setItem('erp_auth_token', 'tok');
    fetchMock.mockResolvedValue(json({ ok: 1 }));
    const res = await apiFetch('/api/v1/x', { params: { a: 1, b: undefined, c: 'x y' } });
    expect(res).toEqual({ ok: 1 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/x\?a=1&c=x%20y$/);
    expect(init.headers.Authorization).toBe('Bearer tok');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(init.credentials).toBe('include');
  });

  it('omits Content-Type for FormData and Authorization without a token', async () => {
    fetchMock.mockResolvedValue(json({}));
    await apiFetch('/u', { method: 'POST', body: new FormData() });
    const init = fetchMock.mock.calls[0][1];
    expect(init.headers['Content-Type']).toBeUndefined();
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('returns text for non-JSON responses', async () => {
    fetchMock.mockResolvedValue(new Response('plain', { headers: { 'content-type': 'text/plain' } }));
    expect(await apiFetch<string>('/t')).toBe('plain');
  });
});

describe('apiFetch error handling', () => {
  it('uses the backend message and toasts', async () => {
    fetchMock.mockResolvedValue(json({ message: 'Boom' }, 400));
    await expect(apiFetch('/e')).rejects.toMatchObject({ name: 'ApiError', message: 'Boom', status: 400 });
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  it('falls back to the error field and suppresses the toast when asked', async () => {
    fetchMock.mockResolvedValue(json({ error: 'Bad' }, 422));
    await expect(apiFetch('/e', { showErrorToast: false })).rejects.toThrow('Bad');
    expect(toast.error).not.toHaveBeenCalled();
  });

  it.each([404, 403, 500, 418])('produces a non-empty fallback message for non-JSON %i', async (status) => {
    fetchMock.mockResolvedValue(new Response('<html>', { status }));
    const err = (await apiFetch('/e', { showErrorToast: false }).catch((e) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(status);
    expect(err.message.length).toBeGreaterThan(0);
  });

  it('wraps network failures in an ApiError without status and toasts', async () => {
    fetchMock.mockRejectedValue(new TypeError('down'));
    const err = (await apiFetch('/e').catch((e) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBeUndefined();
    expect(toast.error).toHaveBeenCalledTimes(1);
    toast.error.mock.calls[0][1].action.onClick();
    expect(window.location.reload).toHaveBeenCalled();
  });
});

describe('apiFetch 401 refresh flow', () => {
  it('refreshes the token and retries the original request once', async () => {
    localStorage.setItem('erp_auth_token', 'old');
    fetchMock
      .mockResolvedValueOnce(json({ message: 'expired' }, 401))
      .mockResolvedValueOnce(json({ accessToken: 'new', role: 'ADMIN' }))
      .mockResolvedValueOnce(json({ data: 42 }));
    const res = await apiFetch('/api/v1/me');
    expect(res).toEqual({ data: 42 });
    expect(fetchMock.mock.calls[1][0]).toMatch(/auth\/refresh-token$/);
    expect(fetchMock.mock.calls[2][1].headers.Authorization).toBe('Bearer new');
    expect(localStorage.getItem('erp_auth_token')).toBe('new');
    expect(localStorage.getItem('erp_mock_role')).toBe('ADMIN');
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('clears the session and redirects when refresh fails', async () => {
    localStorage.setItem('erp_auth_token', 'old');
    localStorage.setItem('erp_user_session', '{}');
    fetchMock
      .mockResolvedValueOnce(json({ message: 'expired' }, 401))
      .mockResolvedValueOnce(json({}, 401)) // refresh rejected
      .mockResolvedValueOnce(new Response(null, { status: 200 })); // DELETE /api/session
    await expect(apiFetch('/api/v1/me', { showErrorToast: false })).rejects.toMatchObject({ status: 401 });
    expect(localStorage.getItem('erp_auth_token')).toBeNull();
    expect(localStorage.getItem('erp_user_session')).toBeNull();
    expect(fetchMock.mock.calls[2][0]).toBe('/api/session');
    expect(assign.href).toBe('/auth/login?expired=true');
  });

  it('does not redirect when already on an /auth/ page and does not refresh without a token', async () => {
    vi.stubGlobal('location', { href: '', pathname: '/auth/login', reload: vi.fn() });
    fetchMock.mockResolvedValue(json({ message: 'no' }, 401));
    await expect(apiFetch('/api/v1/me', { showErrorToast: false })).rejects.toMatchObject({ status: 401 });
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('refresh-token'))).toBe(false);
    expect(window.location.href).toBe('');
  });

  it('never loops: a retried request that 401s again fails without a second refresh', async () => {
    localStorage.setItem('erp_auth_token', 'old');
    fetchMock
      .mockResolvedValueOnce(json({}, 401))
      .mockResolvedValueOnce(json({ accessToken: 'n', role: 'DEVELOPER' }))
      .mockResolvedValueOnce(json({}, 401))
      .mockResolvedValue(new Response(null));
    await expect(apiFetch('/x', { showErrorToast: false })).rejects.toMatchObject({ status: 401 });
    const refreshes = fetchMock.mock.calls.filter(([u]) => String(u).includes('refresh-token'));
    expect(refreshes).toHaveLength(1);
  });

  it('survives a refresh request that throws', async () => {
    localStorage.setItem('erp_auth_token', 'old');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    fetchMock
      .mockResolvedValueOnce(json({}, 401))
      .mockRejectedValueOnce(new Error('net'))
      .mockResolvedValue(new Response(null));
    await expect(apiFetch('/x', { showErrorToast: false })).rejects.toMatchObject({ status: 401 });
    expect(localStorage.getItem('erp_auth_token')).toBeNull();
    spy.mockRestore();
  });
});

describe('apiDownload', () => {
  it('downloads using the Content-Disposition filename', async () => {
    localStorage.setItem('erp_auth_token', 't');
    fetchMock.mockResolvedValue(
      new Response('pdf', { headers: { 'Content-Disposition': 'attachment; filename="inv-1.pdf"' } }),
    );
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const clicked: string[] = [];
    const orig = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) { clicked.push(this.download); };
    await apiDownload('/api/v1/inv', 'fallback.pdf');
    HTMLAnchorElement.prototype.click = orig;
    expect(clicked).toEqual(['inv-1.pdf']);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer t');
  });

  it('throws and toasts on failure', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 403 }));
    await expect(apiDownload('/x', 'f')).rejects.toMatchObject({ status: 403 });
    expect(toast.error).toHaveBeenCalled();
  });
});
