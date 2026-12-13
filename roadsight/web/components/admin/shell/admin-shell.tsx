'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Icon } from '../ui/icon';
import { ADMIN_NAV, NavigationRail, isNavActive } from './navigation-rail';
import { TopAppBar } from './top-app-bar';
import { useUsers } from '@/lib/data/hooks';
import { useIsOnline, useIsPhone } from '@/lib/hooks/ui';
import { useLocale } from '@/lib/i18n/locale-provider';
import { cn } from '@/lib/utils';

function Notice({ icon, tone = 'info', children }: { icon: string; tone?: 'info' | 'error'; children: ReactNode }) {
  return (
    <div
      role="status"
      className={cn(
        'type-label mx-3 mt-3 flex items-center gap-2 rounded-2xl px-4 py-3 sm:mx-6',
        tone === 'error' ? 'bg-error-container text-on-error-container' : 'bg-secondary-container text-on-secondary-container',
      )}
    >
      <Icon name={icon} size={20} />
      <span>{children}</span>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  const pathname = usePathname();
  const isPhone = useIsPhone();
  const online = useIsOnline();
  const users = useUsers();
  const account = users.data?.find((user) => user.est_moi);

  return (
    <div className="flex min-h-dvh bg-surface text-on-surface">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
      >
        {t('nav.skip')}
      </a>
      <NavigationRail pathname={pathname} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopAppBar account={account} />

        <nav aria-label={t('nav.label')} className="flex gap-2 overflow-x-auto border-b border-outline px-4 py-2 sm:hidden">
          {ADMIN_NAV.map((item) => {
            const active = isNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'type-label shrink-0 rounded-full px-4 py-2 font-semibold',
                  active ? 'bg-primary-container text-on-primary-container' : 'text-on-surface-variant',
                )}
              >
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>

        {!online && (
          <Notice icon="cloud_off" tone="error">
            {t('offline.notice')}
          </Notice>
        )}
        {isPhone && <Notice icon="smartphone">{t('phone.readonly')}</Notice>}

        <main id="contenu" tabIndex={-1} className="flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 xl:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
