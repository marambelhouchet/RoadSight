import type { Metadata, Viewport } from 'next';
import './globals.css';
import { I18nProvider } from '@/lib/i18n';
import { getLang, getTheme } from '@/lib/server';

export const metadata: Metadata = {
  title: { default: 'RoadSight', template: '%s · RoadSight' },
  description: 'Détection des dangers routiers par la caméra d’un smartphone. Démonstration Médenine.',
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#0f1b2d',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getLang();
  const theme = getTheme();
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  // Le thème "system" ne pose pas d'attribut : la préférence du navigateur s'applique.
  const themeAttr = theme === 'system' ? undefined : theme;
  return (
    <html lang={lang} dir={dir} data-theme={themeAttr} suppressHydrationWarning>
      <body className={lang === 'ar' ? 'font-sans' : undefined}>
        <I18nProvider lang={lang}>{children}</I18nProvider>
      </body>
    </html>
  );
}
