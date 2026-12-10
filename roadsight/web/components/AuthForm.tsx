'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useT } from '@/lib/i18n';
import { Button, Card, Field, Input, Notice } from './ui';
const DEMO_NOTE = 'Démo : conducteur@roadsight.tn ou admin@roadsight.tn, mot de passe demo1234.';

type Mode = 'login' | 'register';

export function AuthForm({ mode }: { mode: Mode }) {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const [serverError, setServerError] = useState<string | undefined>();

  const schema = z.object({
    nom: mode === 'register' ? z.string().min(2, t('required')) : z.string().optional(),
    email: z.string().min(1, t('required')).email(t('invalidEmail')),
    password: z
      .string()
      .min(1, t('required'))
      .min(8, t('passwordMin')),
  });
  type Values = z.infer<typeof schema>;

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { nom: '', email: '', password: '' },
  });

  const onSubmit = async (values: Values) => {
    setServerError(undefined);
    const res = await fetch(mode === 'login' ? '/api/auth/login' : '/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setServerError(
        typeof j.detail === 'string' ? j.detail : mode === 'login' ? t('loginError') : t('registerError'),
      );
      return;
    }
    const { role } = (await res.json()) as { role: 'admin' | 'conducteur' };
    const next = params.get('next');
    const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
    router.push(safeNext ?? (role === 'admin' ? '/admin' : '/driver'));
    router.refresh();
  };

  const isLogin = mode === 'login';
  return (
    <Card className="mx-auto w-full max-w-md p-7 shadow-lg md:p-9">
      <h1 className="text-2xl font-semibold">{isLogin ? t('loginTitle') : t('registerTitle')}</h1>
      <p className="mt-1 mb-6 text-muted">{isLogin ? t('loginSub') : t('registerSub')}</p>

      {params.get('expired') && (
        <div className="mb-4"><Notice tone="warn">{t('loginError')}</Notice></div>
      )}
      {serverError && <div className="mb-4"><Notice tone="danger">{serverError}</Notice></div>}

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
        {!isLogin && (
          <Field label={t('nom')} error={errors.nom?.message}>
            <Input autoComplete="name" aria-invalid={!!errors.nom} {...register('nom')} />
          </Field>
        )}
        <Field label={t('email')} error={errors.email?.message}>
          <Input type="email" autoComplete="email" inputMode="email" aria-invalid={!!errors.email} {...register('email')} />
        </Field>
        <Field label={t('password')} hint={t('passwordHint')} error={errors.password?.message}>
          <Input
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            aria-invalid={!!errors.password}
            {...register('password')}
          />
        </Field>
        <Button type="submit" variant="primary" size="lg" disabled={isSubmitting} className="mt-2">
          {isLogin ? t('loginSubmit') : t('registerSubmit')}
        </Button>
      </form>

      <p className="mt-6 text-sm text-muted">
        {isLogin ? t('noAccount') : t('haveAccount')}{' '}
        <Link href={isLogin ? '/register' : '/login'} className="font-semibold text-info underline underline-offset-2">
          {isLogin ? t('navRegister') : t('navLogin')}
        </Link>
      </p>
      {isLogin && <p className="mt-4 text-xs text-muted">{DEMO_NOTE}</p>}
    </Card>
  );
}
