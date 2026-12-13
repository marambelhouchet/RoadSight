import type { Metadata, Viewport } from 'next'
import { Noto_Sans_Arabic, Plus_Jakarta_Sans } from 'next/font/google'
import 'material-symbols/rounded.css'
import './globals.css'
import { Providers } from '@/components/providers'
import { directionOf } from '@/lib/i18n/locale'
import { getServerLocale } from '@/lib/i18n/server'

const latin = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-latin', display: 'swap' })
const arabic = Noto_Sans_Arabic({
  subsets: ['arabic'],
  variable: '--font-arabic',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'RoadSight · Administration',
  description:
    'Administration de RoadSight, détection des dangers routiers pour la région de Médenine.',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F7F6F2' },
    { media: '(prefers-color-scheme: dark)', color: '#0E1613' },
  ],
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getServerLocale()

  return (
    <html
      lang={locale}
      dir={directionOf(locale)}
      suppressHydrationWarning
      className={`${latin.variable} ${arabic.variable}`}
    >
      <body className="min-h-dvh antialiased">
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  )
}
