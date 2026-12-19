import { describe, it, expect } from 'vitest';
import { vi, en } from '@/lib/i18n/messages';
import { translate } from '@/lib/i18n';

describe('i18n dictionaries', () => {
  it('vi and en have identical keys', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(vi).sort());
  });

  it('has no empty strings and matching {placeholders}', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(vi) as (keyof typeof vi)[]) {
      expect(vi[k].trim(), k).not.toBe('');
      expect(en[k].trim(), k).not.toBe('');
      expect(ph(en[k]), k).toEqual(ph(vi[k]));
    }
  });

  it('translate substitutes params', () => {
    expect(translate('en', 'header.minutesAgo', { n: 5 })).toBe('5 min ago');
    expect(translate('vi', 'header.minutesAgo', { n: 5 })).toBe('5 phút trước');
  });
});
