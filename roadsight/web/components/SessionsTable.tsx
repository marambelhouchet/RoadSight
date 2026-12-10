'use client';

import { useT, useI18n } from '@/lib/i18n';
import { useAsync } from '@/lib/hooks';
import { data } from '@/lib/data';
import { formatDateTime, formatNumber } from '@/lib/format';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Skeleton } from './ui';

export function SessionsTable() {
  const t = useT();
  const { lang } = useI18n();
  const sessions = useAsync(() => data.sessions(), []);

  const durationMin = (debut: string, fin: string | null) => {
    if (!fin) return null;
    return Math.round((new Date(fin).getTime() - new Date(debut).getTime()) / 60000);
  };

  return (
    <div className="grid gap-6">
      <PageHeader title={t('historyTitle')} subtitle={t('historySub')} />
      {sessions.error && <ErrorState message={sessions.error} onRetry={sessions.reload} />}
      {sessions.loading && !sessions.data ? (
        <Skeleton className="h-64" />
      ) : (sessions.data?.length ?? 0) === 0 ? (
        <EmptyState title={t('noHistory')} />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="sr-only">{t('historyTitle')}</caption>
            <thead>
              <tr className="border-b border-edge text-muted">
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('colDate')}</th>
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('colDuration')}</th>
                <th scope="col" className="px-4 py-3 text-end font-medium">{t('colDistance')}</th>
                <th scope="col" className="px-4 py-3 text-end font-medium">{t('colDetections')}</th>
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('colStatus')}</th>
              </tr>
            </thead>
            <tbody>
              {sessions.data?.map((s) => {
                const dur = durationMin(s.debut, s.fin);
                return (
                  <tr key={s.id} className="border-b border-edge last:border-0">
                    <td className="px-4 py-3 tabular-nums">{formatDateTime(s.debut, lang)}</td>
                    <td className="px-4 py-3 tabular-nums">{dur == null ? '—' : `${dur} min`}</td>
                    <td className="px-4 py-3 text-end tabular-nums">{formatNumber(s.distance_km, lang, 1)} {t('unitKm')}</td>
                    <td className="px-4 py-3 text-end tabular-nums">{formatNumber(s.nb_detections, lang)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={s.fin ? 'neutral' : 'info'}>{s.fin ? t('sessionDone') : t('sessionOpen')}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
