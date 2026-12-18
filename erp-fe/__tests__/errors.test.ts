import { describe, expect, it } from 'vitest';
import { getErrorMessage } from '@/lib/errors';

describe('getErrorMessage', () => {
  it('reads Error messages', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('boom');
  });
  it('accepts plain strings', () => {
    expect(getErrorMessage('oops')).toBe('oops');
  });
  it('falls back for unknown shapes and empty messages', () => {
    expect(getErrorMessage({ code: 1 }, 'fallback')).toBe('fallback');
    expect(getErrorMessage(new Error(''), 'fallback')).toBe('fallback');
    expect(getErrorMessage(null)).toBe('');
  });
});
