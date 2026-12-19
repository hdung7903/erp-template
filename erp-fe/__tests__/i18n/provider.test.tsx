import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { I18nProvider, useI18n, LOCALE_STORAGE_KEY } from '@/lib/i18n';
import { LanguageSwitcher } from '@/components/language-switcher';

function Probe() {
  const { t } = useI18n();
  return <p data-testid="p">{t('login.submit')}</p>;
}

describe('I18nProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = '';
  });

  it('defaults to vi', () => {
    render(<I18nProvider><Probe /></I18nProvider>);
    expect(screen.getByTestId('p').textContent).toBe('Đăng nhập');
    expect(document.documentElement.lang).toBe('vi');
  });

  it('switches to en, persists, and updates html lang', () => {
    render(<I18nProvider><LanguageSwitcher /><Probe /></I18nProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(screen.getByTestId('p').textContent).toBe('Sign in');
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('restores stored locale', () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    render(<I18nProvider><Probe /></I18nProvider>);
    expect(screen.getByTestId('p').textContent).toBe('Sign in');
  });
});
