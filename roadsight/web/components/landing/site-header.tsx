'use client';

import Link from 'next/link';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/admin/ui/icon';
import { useLocale } from '@/lib/i18n/locale-provider';
import { landingCopy } from '@/lib/landing-copy';
import { cn } from '@/lib/utils';

export function SiteHeader() {
  const { locale, setLocale, t } = useLocale();
  const copy = landingCopy(locale);
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    { href: '#fonctionnement', label: copy.nav.how },
    { href: '#impact', label: copy.nav.impact },
    { href: '#reseau', label: copy.nav.network },
    { href: '#confidentialite', label: copy.nav.privacy },
  ];

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 md:px-6">
      <div
        className={cn(
          'mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-full border px-3 py-2 transition-all duration-500 md:px-4',
          scrolled
            ? 'border-outline bg-surface-container/85 shadow-lg shadow-scrim/5 backdrop-blur-xl'
            : 'border-transparent bg-transparent',
        )}
      >
        <Link href="/" aria-label={copy.nav.home} className="flex items-center gap-2 rounded-full pe-2">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-on-primary">
            <Icon name="route" size={20} />
          </span>
          <span className="text-base font-bold tracking-tight">RoadSight</span>
        </Link>

        <nav aria-label={t('nav.label')} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="rounded-full px-4 py-2 text-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setLocale(locale === 'ar' ? 'fr' : 'ar')}
            aria-label={t('locale.toggle')}
            className="rounded-full px-3 py-2 text-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          >
            {locale === 'ar' ? t('locale.toFr') : t('locale.toAr')}
          </button>
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={t('theme.toggle')}
            className="flex size-10 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          >
            <Icon name={isDark ? 'light_mode' : 'dark_mode'} size={20} />
          </button>
          <Link
            href="/admin"
            className="ms-1 hidden items-center gap-2 rounded-full bg-on-surface px-4 py-2 text-sm font-semibold text-surface transition-transform hover:scale-[1.03] sm:flex"
          >
            {copy.nav.admin}
            <Icon name="arrow_forward" size={16} className="rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </header>
  );
}
