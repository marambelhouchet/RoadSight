'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, useTransition, type ReactNode } from 'react';
import {
  BarChart3, Car, ClipboardCheck, Download, History, Languages, LogOut, Map as MapIcon,
  Menu, Monitor, Moon, Settings, ShieldCheck, Sun, Users, X,
} from 'lucide-react';
import { useI18n, useT } from '@/lib/i18n';
import type { Lang } from '@/lib/format';
import type { Dict } from '@/lib/dict';
import type { Role } from '@/lib/domain';
import { Button } from './ui';

type Theme = 'light' | 'dark' | 'system';

async function savePrefs(body: Record<string, string | boolean>) {
  await fetch('/api/prefs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

/** Bascule FR / AR : préférence en cookie, puis rendu serveur rafraîchi. */
export function LanguageSwitch() {
  const { lang } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const next: Lang = lang === 'fr' ? 'ar' : 'fr';
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      aria-label={lang === 'fr' ? 'Passer en arabe' : 'التبديل إلى الفرنسية'}
      onClick={async () => {
        await savePrefs({ lang: next });
        start(() => router.refresh());
      }}
    >
      <Languages size={17} aria-hidden />
      <span className="hidden font-medium sm:inline">{lang === 'fr' ? 'العربية' : 'Français'}</span>
    </Button>
  );
}

/** Bascule clair / sombre / automatique. Application immédiate, puis sauvegarde. */
export function ThemeToggle({ theme }: { theme: Theme }) {
  const t = useT();
  const router = useRouter();
  const [current, setCurrent] = useState<Theme>(theme);
  const order: Theme[] = ['light', 'dark', 'system'];
  const labels: Record<Theme, keyof Dict> = { light: 'themeLight', dark: 'themeDark', system: 'themeSystem' };
  const Icon = current === 'light' ? Sun : current === 'dark' ? Moon : Monitor;
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={`${t('themeLabel')} : ${t(labels[current])}`}
      title={`${t('themeLabel')} : ${t(labels[current])}`}
      onClick={async () => {
        const next = order[(order.indexOf(current) + 1) % order.length];
        setCurrent(next);
        const root = document.documentElement;
        if (next === 'system') root.removeAttribute('data-theme');
        else root.setAttribute('data-theme', next);
        await savePrefs({ theme: next });
        router.refresh();
      }}
    >
      <Icon size={17} aria-hidden />
      <span className="hidden font-medium md:inline">{t(labels[current])}</span>
    </Button>
  );
}

function LogoutButton({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push('/login');
        router.refresh();
      }}
      className={`inline-flex min-h-[42px] items-center gap-2 rounded-input px-3 text-sm font-medium transition-colors ${
        compact ? 'text-white/80 hover:bg-white/10 hover:text-white' : 'text-muted hover:bg-surface-2 hover:text-ink'
      }`}
    >
      <LogOut size={17} aria-hidden />
      <span>{t('logout')}</span>
    </button>
  );
}

function Brand({ dark = false }: { dark?: boolean }) {
  const t = useT();
  return (
    <Link href="/" className="group flex shrink-0 items-center gap-3 rounded-input">
      <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-input bg-accent text-night shadow-sm">
        <Car size={20} strokeWidth={2.2} />
      </span>
      <span className="grid min-w-0 leading-tight">
        <span className={`truncate text-[17px] font-semibold tracking-tight ${dark ? 'text-white' : ''}`}>{t('appName')}</span>
        <span className="mt-1 hidden truncate text-[11px] font-medium uppercase tracking-[0.14em] text-subtle sm:block">{t('brandSub')}</span>
      </span>
    </Link>
  );
}

const ICONS = { Car, MapIcon, History, Settings, BarChart3, ClipboardCheck, Users, Download } as const;
type IconKey = keyof typeof ICONS;

interface NavItem { href: string; key: keyof Dict; icon: IconKey; }
interface NavGroup { label: keyof Dict; items: NavItem[]; }

const NAV: Record<Role, NavGroup[]> = {
  conducteur: [
    {
      label: 'sectionDriver',
      items: [
        { href: '/driver', key: 'navDriver', icon: 'Car' },
        { href: '/driver/history', key: 'navHistory', icon: 'History' },
        { href: '/map', key: 'navMap', icon: 'MapIcon' },
      ],
    },
    { label: 'sectionAccount', items: [{ href: '/settings', key: 'navSettings', icon: 'Settings' }] },
  ],
  admin: [
    {
      label: 'sectionSupervision',
      items: [
        { href: '/admin', key: 'navDash', icon: 'BarChart3' },
        { href: '/admin/review', key: 'navReview', icon: 'ClipboardCheck' },
        { href: '/map', key: 'navMap', icon: 'MapIcon' },
      ],
    },
    {
      label: 'sectionAdmin',
      items: [
        { href: '/admin/users', key: 'navUsers', icon: 'Users' },
        { href: '/admin/exports', key: 'navExports', icon: 'Download' },
      ],
    },
    {
      label: 'sectionDriver',
      items: [
        { href: '/driver', key: 'navDriver', icon: 'Car' },
        { href: '/driver/history', key: 'navHistory', icon: 'History' },
      ],
    },
    { label: 'sectionAccount', items: [{ href: '/settings', key: 'navSettings', icon: 'Settings' }] },
  ],
};

function isActive(pathname: string, href: string) {
  if (href === '/admin' || href === '/driver') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarNav({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const t = useT();
  const pathname = usePathname();
  return (
    <nav aria-label={t('mobileNav')} className="grid gap-6">
      {NAV[role].map((group) => (
        <div key={group.label} className="grid gap-1">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">{t(group.label)}</p>
          {group.items.map(({ href, key, icon }) => {
            const Icon = ICONS[icon];
            const active = isActive(pathname, href);
            return (
              <Link
                key={href + key}
                href={href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex min-h-[42px] items-center gap-3 rounded-input px-3 text-[15px] font-medium transition-colors ${
                  active ? 'bg-white/12 text-white' : 'text-white/75 hover:bg-white/8 hover:text-white'
                }`}
              >
                {active && <span aria-hidden className="absolute inset-y-2 start-0 w-1 rounded-full bg-accent" />}
                <Icon size={18} aria-hidden className={active ? 'text-accent' : ''} />
                <span>{t(key)}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ role }: { role: Role }) {
  const t = useT();
  return (
    <div className="grid gap-3 border-t border-white/10 pt-4">
      <div className="flex items-center gap-3 rounded-input bg-white/6 p-3">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-night" aria-hidden>
          <ShieldCheck size={18} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{t(role === 'admin' ? 'roleAdmin' : 'roleConducteur')}</p>
          <p className="truncate text-xs text-white/55">{t('appName')}</p>
        </div>
      </div>
      <LogoutButton compact />
    </div>
  );
}

/** Coque de l'espace connecté : barre latérale (desktop), tiroir (mobile), barre supérieure. */
export function AppShell({ role, theme, children }: { role: Role; theme: Theme; children: ReactNode }) {
  const t = useT();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);

  useEffect(() => { setDrawer(false); }, [pathname]);
  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawer(false); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [drawer]);

  const currentLabel = (() => {
    for (const g of NAV[role]) for (const i of g.items) if (isActive(pathname, i.href)) return t(i.key);
    return t('appName');
  })();

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-input focus:bg-accent focus:px-3 focus:py-2 focus:text-night">
        {t('skipToContent')}
      </a>

      {/* Barre latérale fixe (desktop) */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-[264px] flex-col border-e border-white/5 bg-sidebar px-4 py-5 text-white lg:flex">
        <div className="px-1 pb-6"><Brand dark /></div>
        <div className="min-h-0 flex-1 overflow-y-auto pe-1"><SidebarNav role={role} /></div>
        <SidebarFooter role={role} />
      </aside>

      {/* Tiroir mobile */}
      {drawer && (
        <button aria-label={t('close')} onClick={() => setDrawer(false)} className="fixed inset-0 z-40 bg-night/60 lg:hidden" tabIndex={-1} />
      )}
      <aside
        aria-hidden={!drawer}
        className={`fixed inset-y-0 start-0 z-50 flex w-[280px] max-w-[86vw] flex-col bg-sidebar px-4 py-5 text-white shadow-lg transition-transform duration-200 lg:hidden ${
          drawer ? 'translate-x-0' : '-translate-x-full [[dir=rtl]_&]:translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between pb-6">
          <Brand dark />
          <button type="button" onClick={() => setDrawer(false)} aria-label={t('close')} className="grid h-10 w-10 place-items-center rounded-input text-white/80 hover:bg-white/10">
            <X size={20} aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto"><SidebarNav role={role} onNavigate={() => setDrawer(false)} /></div>
        <SidebarFooter role={role} />
      </aside>

      <div className="flex min-h-dvh flex-col lg:ps-[264px]">
        {/* Barre supérieure */}
        <header className="sticky top-0 z-20 border-b border-edge bg-surface/90 backdrop-blur-md">
          <div className="flex h-16 items-center gap-3 px-4 md:px-8">
            <button
              type="button"
              onClick={() => setDrawer(true)}
              aria-label={t('openMenu')}
              aria-expanded={drawer}
              className="grid h-10 w-10 place-items-center rounded-input border border-edge-strong bg-surface text-ink shadow-sm lg:hidden"
            >
              <Menu size={20} aria-hidden />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm text-subtle lg:hidden">{t('appName')}</p>
              <p className="truncate text-[15px] font-semibold">{currentLabel}</p>
            </div>
            <div className="ms-auto flex items-center gap-1">
              <ThemeToggle theme={theme} />
              <LanguageSwitch />
            </div>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 md:px-8 md:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}

/** En-tête de l'espace public (accueil, connexion, inscription). */
export function PublicHeader({ theme = 'system', children }: { theme?: Theme; children?: ReactNode }) {
  const t = useT();
  return (
    <header className="sticky top-0 z-20 border-b border-edge bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-3 px-4">
        <Brand />
        <nav className="ms-6 hidden items-center gap-1 md:flex" aria-label={t('mobileNav')}>
          <Link href="/map" className="rounded-input px-3 py-2 text-sm font-medium text-muted hover:bg-surface-2 hover:text-ink">{t('navMap')}</Link>
        </nav>
        <div className="ms-auto flex items-center gap-1">
          <ThemeToggle theme={theme} />
          <LanguageSwitch />
          {children ?? (
            <div className="ms-2 flex items-center gap-2">
              <Link href="/login" className="hidden min-h-[40px] items-center rounded-input px-3 text-sm font-semibold text-ink hover:bg-surface-2 sm:inline-flex">
                {t('navLogin')}
              </Link>
              <Link href="/register" className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-input bg-primary px-4 text-sm font-semibold text-primary-ink shadow-sm hover:bg-primary-hover">
                {t('navRegister')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
