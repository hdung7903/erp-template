import { describe, it, expect } from 'vitest';
import { parseBuildInfo } from '@/lib/build-info';

describe('parseBuildInfo', () => {
  it('extracts version and short commit', () => {
    const d = parseBuildInfo({
      app: { name: 'X', commit: '0123456789abcdef' },
      build: { version: '1.2.3', time: '2026-01-01T00:00:00Z' },
    });
    expect(d).toMatchObject({ name: 'X', version: '1.2.3', shortCommit: '0123456', builtAt: '2026-01-01T00:00:00Z' });
  });

  it('treats unknown commit and missing payload as absent', () => {
    expect(parseBuildInfo({ app: { commit: 'unknown' } }).commit).toBeNull();
    expect(parseBuildInfo(undefined)).toMatchObject({ name: 'HDWorkspace', version: null, commit: null });
  });
});
