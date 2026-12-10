import { Suspense } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AuthForm } from '@/components/AuthForm';
import { tServer } from '@/lib/i18n-server';
import { getLang } from '@/lib/server';

export const metadata = { title: 'Connexion' };

export default function LoginPage() {
  const t = tServer(getLang());
  return (
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="absolute -end-24 -top-24 h-96 w-96 rounded-full bg-primary/30 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 -start-16 h-80 w-80 rounded-full bg-accent/15 blur-3xl" />
        <div className="relative grid max-w-md gap-6">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white">{t('loginBrandTitle')}</h2>
          <p className="text-white/75">{t('loginBrandBody')}</p>
          <ul className="grid gap-3 pt-2">
            {[t('loginBrandPoint1'), t('loginBrandPoint2'), t('loginBrandPoint3')].map((p) => (
              <li key={p} className="flex items-start gap-3 text-white/90">
                <CheckCircle2 size={20} aria-hidden className="mt-0.5 shrink-0 text-accent" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/50">{t('estimateDisclaimer')}</p>
      </aside>
      <div className="flex items-center justify-center px-4 py-12">
        <Suspense fallback={null}>
          <AuthForm mode="login" />
        </Suspense>
      </div>
    </div>
  );
}
