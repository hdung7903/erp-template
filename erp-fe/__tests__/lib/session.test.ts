import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { setSessionCookie, clearSessionCookie } from '@/lib/session';

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => { fetchMock = vi.fn().mockResolvedValue(new Response()); vi.stubGlobal('fetch', fetchMock); });
afterEach(() => vi.unstubAllGlobals());

describe('session cookie helpers', () => {
  it('POSTs the token', async () => {
    await setSessionCookie('abc');
    expect(fetchMock).toHaveBeenCalledWith('/api/session', expect.objectContaining({ method: 'POST', body: JSON.stringify({ token: 'abc' }) }));
  });
  it('ignores an empty token', async () => {
    await setSessionCookie('');
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('DELETEs on clear', async () => {
    await clearSessionCookie();
    expect(fetchMock).toHaveBeenCalledWith('/api/session', { method: 'DELETE' });
  });
  it('swallows network errors', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    fetchMock.mockRejectedValue(new Error('x'));
    await expect(setSessionCookie('a')).resolves.toBeUndefined();
    await expect(clearSessionCookie()).resolves.toBeUndefined();
    expect(spy).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });
});
