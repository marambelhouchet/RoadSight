'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useT } from '@/lib/i18n';
import { Card, Field, PageHeader, Select } from './ui';
import { LanguageSwitch } from './Chrome';

export function SettingsPanel({ theme, soundOn }: { theme: 'light' | 'dark' | 'system'; soundOn: boolean }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [themeValue, setThemeValue] = useState(theme);
  const [sound, setSound] = useState(soundOn);

  const save = async (body: Record<string, string>) => {
    await fetch('/api/prefs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    start(() => router.refresh());
  };

  return (
    <div className="grid max-w-2xl gap-6">
      <PageHeader title={t('settingsTitle')} subtitle={t('settingsSub')} />
      <Card className="grid gap-6">
        <div className="grid gap-2">
          <span className="text-sm font-semibold">{t('langLabel')}</span>
          <div><LanguageSwitch /></div>
        </div>
        <Field label={t('themeLabel')}>
          <Select
            value={themeValue}
            disabled={pending}
            onChange={(e) => {
              const v = e.target.value as 'light' | 'dark' | 'system';
              setThemeValue(v);
              save({ theme: v });
            }}
          >
            <option value="light">{t('themeLight')}</option>
            <option value="dark">{t('themeDark')}</option>
            <option value="system">{t('themeSystem')}</option>
          </Select>
        </Field>
        <label className="flex min-h-[44px] items-center gap-3">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[var(--info)]"
            checked={sound}
            onChange={(e) => {
              setSound(e.target.checked);
              save({ sound: e.target.checked ? 'on' : 'off' });
            }}
          />
          <span className="font-medium">{t('soundLabel')}</span>
        </label>
        <Link href="/privacy" className="font-semibold text-info underline underline-offset-2">
          {t('privacyLink')}
        </Link>
      </Card>
    </div>
  );
}
