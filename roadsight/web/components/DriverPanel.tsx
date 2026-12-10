'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Play, ShieldAlert, Timer, Route, Radar } from 'lucide-react';
import { useT, useI18n } from '@/lib/i18n';
import { data } from '@/lib/data';
import { useAsync } from '@/lib/hooks';
import { formatDateTime, formatNumber } from '@/lib/format';
import { Button, Card, Modal, Notice, Skeleton, ErrorState, EmptyState } from './ui';

/** Accueil conducteur : démarrer une session après avertissement de sécurité et consentement. */
export function DriverPanel({ consentGiven }: { consentGiven: boolean }) {
  const t = useT();
  const { lang } = useI18n();
  const router = useRouter();
  const [step, setStep] = useState<'idle' | 'safety' | 'consent'>('idle');
  const [consentOk, setConsentOk] = useState(consentGiven);
  const [refused, setRefused] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const sessions = useAsync(() => data.sessions(), []);

  const weekAgo = Date.now() - 7 * 86400000;
  const week = (sessions.data ?? []).filter((s) => new Date(s.debut).getTime() >= weekAgo);
  const weekKm = week.reduce((s, x) => s + x.distance_km, 0);
  const weekDet = week.reduce((s, x) => s + x.nb_detections, 0);
  const last = sessions.data?.[0];

  const beginSession = async () => {
    setError(undefined);
    setStarting(true);
    try {
      const { id } = await data.startSession();
      router.push(`/driver/session/${id}`);
    } catch {
      setError(t('sessionStartError'));
      setStarting(false);
    }
  };

  const persistConsent = async () => {
    await fetch('/api/prefs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ consent: true }),
    });
    setConsentOk(true);
  };

  const onStart = () => {
    setError(undefined);
    setRefused(false);
    setStep('safety');
  };

  const afterSafety = () => {
    setStep('idle');
    if (consentOk) beginSession();
    else setStep('consent');
  };

  return (
    <div className="grid gap-6">
      <Card className="grid gap-5 p-6 md:p-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{t('driverTitle')}</h1>
          <p className="mt-1 text-muted">{t('driverSub')}</p>
        </div>
        <Button variant="primary" size="xl" onClick={onStart} disabled={starting}>
          <Play size={24} aria-hidden />
          {starting ? t('startingSession') : t('startSession')}
        </Button>
        {error && <Notice tone="danger">{error}</Notice>}
        {refused && <Notice tone="warn">{t('consentRefused')}</Notice>}
      </Card>

      <section aria-label={t('weekKm')} className="grid gap-4 sm:grid-cols-3">
        {sessions.loading && !sessions.data ? (
          <>
            <Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" />
          </>
        ) : sessions.error ? (
          <div className="sm:col-span-3"><ErrorState message={sessions.error} onRetry={sessions.reload} /></div>
        ) : (
          <>
            <Card className="flex items-center gap-4 p-4">
              <Route aria-hidden className="text-info" />
              <div>
                <p className="text-sm text-muted">{t('weekKm')}</p>
                <p className="text-2xl font-semibold tabular-nums">{formatNumber(weekKm, lang, 1)} {t('unitKm')}</p>
              </div>
            </Card>
            <Card className="flex items-center gap-4 p-4">
              <Radar aria-hidden className="text-info" />
              <div>
                <p className="text-sm text-muted">{t('weekDetections')}</p>
                <p className="text-2xl font-semibold tabular-nums">{formatNumber(weekDet, lang)}</p>
              </div>
            </Card>
            <Card className="flex items-center gap-4 p-4">
              <Timer aria-hidden className="text-info" />
              <div>
                <p className="text-sm text-muted">{t('lastSession')}</p>
                <p className="text-base font-semibold">{last ? formatDateTime(last.debut, lang) : t('noSession')}</p>
              </div>
            </Card>
          </>
        )}
      </section>

      {!sessions.loading && sessions.data?.length === 0 && <EmptyState title={t('noSession')} />}

      <Modal
        open={step === 'safety'}
        onClose={() => setStep('idle')}
        title={t('safetyTitle')}
        footer={
          <>
            <Button onClick={() => setStep('idle')}>{t('cancel')}</Button>
            <Button variant="primary" onClick={afterSafety}>
              <ShieldAlert size={18} aria-hidden />{t('safetyAck')}
            </Button>
          </>
        }
      >
        <p>{t('safetyBody')}</p>
      </Modal>

      <Modal
        open={step === 'consent'}
        onClose={() => setStep('idle')}
        title={t('consentTitle')}
        footer={
          <>
            <Button
              onClick={() => { setStep('idle'); setRefused(true); }}
            >
              {t('consentRefuse')}
            </Button>
            <Button
              variant="primary"
              onClick={async () => { await persistConsent(); setStep('idle'); beginSession(); }}
            >
              {t('consentAccept')}
            </Button>
          </>
        }
      >
        <p>{t('consentBody')}</p>
      </Modal>
    </div>
  );
}
