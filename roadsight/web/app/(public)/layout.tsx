import { PublicHeader } from '@/components/Chrome';
import { tServer } from '@/lib/i18n-server';
import { getLang, getTheme } from '@/lib/server';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const t = tServer(getLang());
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-input focus:bg-accent focus:px-3 focus:py-2 focus:text-night">
        {t('skipToContent')}
      </a>
      <PublicHeader theme={getTheme()} />
      <main id="main" className="flex-1">{children}</main>
      <footer className="mt-20 border-t border-edge bg-surface">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 py-8 text-sm text-muted md:flex-row md:items-center md:justify-between">
          <p className="max-w-3xl">{t('landingSources')}</p>
          <p className="shrink-0 text-subtle">{t('estimateDisclaimer')}</p>
        </div>
      </footer>
    </div>
  );
}
