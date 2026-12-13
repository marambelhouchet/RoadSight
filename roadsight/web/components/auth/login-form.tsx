'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icon } from '@/components/admin/ui/icon';
import { useLocale } from '@/lib/i18n/locale-provider';

export function LoginForm() {
  const { t } = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const forbidden = params.get('forbidden') === '1';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError(t('login.error'));
        return;
      }
      const { role } = (await res.json()) as { role: 'admin' | 'conducteur' };
      if (role !== 'admin') {
        await fetch('/api/auth/logout', { method: 'POST' });
        setError(t('login.forbidden'));
        return;
      }
      const next = params.get('next');
      router.replace(next && next.startsWith('/') && !next.startsWith('//') ? next : '/admin');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface px-4 py-12 text-on-surface">
      <div className="w-full max-w-md rounded-3xl bg-surface-container p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-primary text-on-primary">
            <Icon name="route" size={24} />
          </span>
          <div>
            <p className="type-label font-semibold text-on-surface-variant">{t('app.name')}</p>
            <h1 className="type-title font-semibold">{t('login.title')}</h1>
          </div>
        </div>
        <p className="type-body mb-6 text-on-surface-variant">{t('login.subtitle')}</p>

        {forbidden && (
          <p role="alert" className="type-label mb-4 rounded-2xl bg-error-container px-4 py-3 text-on-error-container">
            {t('login.forbidden')}
          </p>
        )}
        {error && (
          <p role="alert" className="type-label mb-4 rounded-2xl bg-error-container px-4 py-3 text-on-error-container">
            {error}
          </p>
        )}

        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="login-email">{t('login.email')}</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="username"
              dir="ltr"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="login-password">{t('login.password')}</Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              dir="ltr"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" size="lg" disabled={busy} className="mt-2">
            {t('login.submit')}
          </Button>
        </form>
      </div>
    </div>
  );
}
