'use client';

import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import { Icon } from '../ui/icon';
import { SearchPalette } from './search-palette';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/lib/i18n/locale-provider';
import type { AdminUser } from '@/lib/types';

export function TopAppBar({ account }: { account: AdminUser | undefined }) {
  const { t, locale, setLocale } = useLocale();
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter();
  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }
  const nextLocale = locale === 'fr' ? 'ar' : 'fr';
  const isDark = resolvedTheme === 'dark';
  const initials = account
    ? account.nom
        .split(' ')
        .map((part) => part.charAt(0))
        .slice(0, 2)
        .join('')
    : '';

  return (
    <header className="sticky top-3 z-30 mx-3 mt-3 flex items-center gap-2 rounded-full border border-outline/60 bg-surface-container/85 p-2 ps-4 shadow-[0_12px_32px_-14px_rgb(0_0_0/0.3)] backdrop-blur-xl sm:mx-6 sm:gap-3">
      <span className="type-title font-bold sm:hidden">{t('app.name')}</span>

      <div className="flex min-w-0 flex-1 justify-center">
        <SearchPalette />
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => setLocale(nextLocale)}
        aria-label={t('locale.toggle')}
        className="shrink-0 rounded-full"
      >
        <span lang={nextLocale}>{t(nextLocale === 'ar' ? 'locale.toAr' : 'locale.toFr')}</span>
      </Button>

      <Button
        variant="ghost"
        size="icon"
        onClick={() => setTheme(isDark ? 'light' : 'dark')}
        aria-label={t('theme.toggle')}
        className="shrink-0 rounded-full"
      >
        <Icon name={isDark ? 'light_mode' : 'dark_mode'} size={20} />
      </Button>

      <div
        role="group"
        aria-label={t('account.label')}
        className="flex shrink-0 items-center gap-2 rounded-full bg-surface-container-high ps-1 pe-3 py-1"
      >
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary"
        >
          {initials}
        </span>
        <div className="hidden flex-col md:flex">
          <span className="type-label font-semibold text-on-surface">{account?.nom ?? t('account.loading')}</span>
          <span className="type-label text-on-surface-variant">{t('role.admin')}</span>
        </div>
      </div>
          <Button
        variant="ghost"
        size="icon"
        onClick={() => void signOut()}
        aria-label={t('account.logout')}
        title={t('account.logout')}
        className="shrink-0 rounded-full"
      >
        <Icon name="logout" size={20} />
      </Button>
      </header>
  );
}
