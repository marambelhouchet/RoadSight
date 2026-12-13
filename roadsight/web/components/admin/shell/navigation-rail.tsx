'use client';

import Link from 'next/link';
import { Icon } from '../ui/icon';
import { useLocale } from '@/lib/i18n/locale-provider';
import type { MessageKey } from '@/lib/i18n/messages';
import { cn } from '@/lib/utils';

type NavTone = 'primary' | 'tertiary' | 'secondary' | 'success';

export const ADMIN_NAV: Array<{ href: string; labelKey: MessageKey; icon: string; tone: NavTone }> = [
  { href: '/admin', labelKey: 'nav.dashboard', icon: 'dashboard', tone: 'primary' },
  { href: '/admin/review', labelKey: 'nav.review', icon: 'fact_check', tone: 'tertiary' },
  { href: '/admin/map', labelKey: 'nav.map', icon: 'map', tone: 'primary' },
  { href: '/admin/users', labelKey: 'nav.users', icon: 'group', tone: 'secondary' },
  { href: '/admin/exports', labelKey: 'nav.exports', icon: 'download', tone: 'success' },
  { href: '/admin/model', labelKey: 'nav.model', icon: 'model_training', tone: 'secondary' },
];

const ACTIVE_CLASS: Record<NavTone, string> = {
  primary: 'bg-primary text-on-primary shadow-md',
  tertiary: 'bg-tertiary text-on-tertiary shadow-md',
  secondary: 'bg-secondary text-on-secondary shadow-md',
  success: 'bg-success text-on-success shadow-md',
};

const ICON_CLASS: Record<NavTone, string> = {
  primary: 'text-primary',
  tertiary: 'text-tertiary',
  secondary: 'text-secondary',
  success: 'text-success',
};

export function isNavActive(pathname: string, href: string): boolean {
  return href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
}

export function NavigationRail({ pathname }: { pathname: string }) {
  const { t } = useLocale();

  return (
    <nav
      aria-label={t('nav.label')}
      className="sticky top-3 m-3 hidden h-[calc(100dvh-1.5rem)] w-20 shrink-0 flex-col gap-2 self-start rounded-[28px] border border-outline/60 bg-surface-container p-3 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.3)] sm:flex xl:w-64"
    >
      <div className="mb-4 flex items-center gap-3 px-1 pt-1">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-md">
          <Icon name="route" size={24} filled />
        </span>
        <div className="hidden flex-col xl:flex">
          <span className="type-title font-bold">{t('app.name')}</span>
          <span className="type-label text-on-surface-variant">{t('app.section')}</span>
        </div>
      </div>
      {ADMIN_NAV.map((item) => {
        const active = isNavActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            title={t(item.labelKey)}
            className={cn(
              'flex items-center gap-3 rounded-full px-3 py-2.5 transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              active ? ACTIVE_CLASS[item.tone] : 'text-on-surface-variant hover:bg-surface-container-high',
            )}
          >
            <Icon name={item.icon} filled={active} size={24} className={cn(!active && ICON_CLASS[item.tone])} />
            <span className="sr-only type-label font-semibold xl:not-sr-only">{t(item.labelKey)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
