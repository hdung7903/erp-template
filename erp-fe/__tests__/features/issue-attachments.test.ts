import { describe, it, expect } from 'vitest';
import { formatFileSize, validateAttachment, MAX_ATTACHMENT_BYTES } from '@/features/board/issue-attachments-panel';

describe('issue attachment validation', () => {
  it('accepts allowed types within the limit', () => {
    expect(validateAttachment({ name: 'Report.PDF', size: 1024 })).toBeNull();
  });
  it('rejects disallowed extensions, oversize and empty files', () => {
    expect(validateAttachment({ name: 'a.exe', size: 10 })).toMatch(/không được hỗ trợ/);
    expect(validateAttachment({ name: 'noext', size: 10 })).toMatch(/không được hỗ trợ/);
    expect(validateAttachment({ name: 'a.txt', size: MAX_ATTACHMENT_BYTES + 1 })).toMatch(/10MB/);
    expect(validateAttachment({ name: 'a.txt', size: 0 })).not.toBeNull();
  });
  it('formats sizes', () => {
    expect(formatFileSize(500)).toBe('500 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(3 * 1024 * 1024)).toBe('3.0 MB');
  });
});
