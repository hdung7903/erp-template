import { describe, it, expect, afterEach } from 'vitest';
import { tr, setRuntimeLocale, getRuntimeLocale, lazyLabels } from '@/lib/i18n/runtime';
import { dictionaries } from '@/lib/i18n/messages';
import { label, STATUS_LABEL, PRIORITY_LABEL, SYSTEM_ROLE_LABEL, PROJECT_ROLE_LABEL, AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL } from '@/lib/labels';
import { notificationHref, NOTIFICATION_TYPE_LABEL } from '@/lib/notification-meta';
import { getErrorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';

afterEach(() => setRuntimeLocale('vi'));

describe('runtime translator', () => {
  it('defaults to vi and switches locale', () => {
    expect(getRuntimeLocale()).toBe('vi');
    setRuntimeLocale('en');
    expect(getRuntimeLocale()).toBe('en');
  });

  it('translates per locale and interpolates params', () => {
    const key = (Object.keys(dictionaries.en) as (keyof typeof dictionaries.en)[]).find((k) => dictionaries.en[k].includes('{'))!;
    const param = /\{(\w+)\}/.exec(dictionaries.en[key])![1];
    setRuntimeLocale('en');
    expect(tr(key, { [param]: 'ZZ' })).toContain('ZZ');
    expect(tr(key, { [param]: 'ZZ' })).not.toContain(`{${param}}`);
  });

  it('returns the key itself for unknown keys', () => {
    expect(tr('no.such.key' as never)).toBe('no.such.key');
  });
});

describe('lazyLabels', () => {
  it('resolves lazily with the active locale and keeps statics', () => {
    const map = lazyLabels({ A: 'label.status.TODO' }, { B: 'static' });
    const vi_ = map.A;
    setRuntimeLocale('en');
    expect(map.A).toBe(dictionaries.en['label.status.TODO']);
    expect(vi_).toBe(dictionaries.vi['label.status.TODO']);
    expect(map.B).toBe('static');
    expect(Object.keys(map).sort()).toEqual(['A', 'B']);
  });
});

describe('labels', () => {
  it('maps known enums and falls back to the raw key or a dash', () => {
    expect(label(STATUS_LABEL, 'BACKLOG')).toBe('Backlog');
    expect(label(STATUS_LABEL, 'WEIRD')).toBe('WEIRD');
    expect(label(STATUS_LABEL, null)).toBe('—');
    expect(label(STATUS_LABEL, undefined)).toBe('—');
  });
  it('every label table entry resolves to a non-empty string', () => {
    for (const m of [STATUS_LABEL, PRIORITY_LABEL, SYSTEM_ROLE_LABEL, PROJECT_ROLE_LABEL, AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, NOTIFICATION_TYPE_LABEL]) {
      for (const v of Object.values(m)) expect(v).toBeTruthy();
    }
  });
});

describe('notificationHref', () => {
  it.each([
    ['ISSUE', '/issues'], ['kanban', '/issues'], ['TIMESHEET', '/timesheet'], ['MILESTONE_DUE', '/billing'],
    ['CONTRACT_EXPIRY', '/hrm/contracts'], ['LEAVE', '/hrm/leaves'], ['TICKET', '/tickets'],
  ])('%s -> %s', (t, href) => expect(notificationHref(t)).toBe(href));
  it('is null for unknown or missing types', () => {
    expect(notificationHref('CHAT')).toBeNull();
    expect(notificationHref(undefined)).toBeNull();
  });
});

describe('small utils', () => {
  it('getErrorMessage', () => {
    expect(getErrorMessage(new Error('a'))).toBe('a');
    expect(getErrorMessage('s')).toBe('s');
    expect(getErrorMessage(new Error(''), 'fb')).toBe('fb');
    expect(getErrorMessage(42, 'fb')).toBe('fb');
    expect(getErrorMessage(null)).toBe('');
  });
  it('cn merges and dedupes tailwind classes', () => {
    expect(cn('p-2', false && 'x', 'p-4')).toBe('p-4');
  });
});
