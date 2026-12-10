'use client';

import { useState } from 'react';
import { Download, Info } from 'lucide-react';
import { useT, useI18n } from '@/lib/i18n';
import { useAsync } from '@/lib/hooks';
import { data } from '@/lib/data';
import { formatDateTime } from '@/lib/format';
import { CLASSES, type Classe } from '@/lib/domain';
import { Button, Card, ErrorState, Field, Notice, PageHeader, Select, Input, Skeleton } from './ui';
import { ClassLabel, SeverityBadge } from './Severity';

type Dataset = 'detections' | 'obstacles' | 'segments' | 'countermeasures';

export function ExportsPanel() {
  const t = useT();
  const { lang } = useI18n();
  const [dataset, setDataset] = useState<Dataset>('detections');
  const [classe, setClasse] = useState<Classe | ''>('');
  const [from, setFrom] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = useAsync(
    () => data.detections({ classe, date_min: from ? new Date(from).toISOString() : undefined, limit: 10 }),
    [classe, from],
  );

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      const blob = dataset === 'obstacles' ? await data.exportObstaclesGeoJson() : await data.exportDetectionsCsv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = dataset === 'obstacles' ? `roadsight-obstacles-${stamp}.geojson` : `roadsight-detections-${stamp}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError(t('exportError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6">
      <PageHeader eyebrow={t('sectionSupervision')} title={t('exportsTitle')} subtitle={t('exportsSub')} />
      <Notice tone="warn">{t('exportNotice')}</Notice>
      {error && <Notice tone="danger">{error}</Notice>}

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card className="grid content-start gap-4">
          <Field label={t('dataset')}>
            <Select value={dataset} onChange={(e) => setDataset(e.target.value as Dataset)}>
              <option value="detections">{t('dsDetections')}</option>
              <option value="obstacles">{t('dsObstacles')}</option>
              <option value="segments" disabled>{t('dsSegments')} — {t('notAvailableApi')}</option>
              <option value="countermeasures" disabled>{t('dsCountermeasures')} — {t('notAvailableApi')}</option>
            </Select>
          </Field>
          <Field label={t('classFilter')}>
            <Select value={classe} onChange={(e) => setClasse(e.target.value as Classe | '')}>
              <option value="">{t('all')}</option>
              {CLASSES.map((c) => <option key={c} value={c}>{t(`cls_${c}` as const)}</option>)}
            </Select>
          </Field>
          <Field label={t('dateFrom')}>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <p className="flex items-start gap-2 text-xs text-muted">
            <Info size={16} aria-hidden className="mt-0.5 shrink-0" />
            {t('notAvailableApi')}
          </p>
          <Button variant="primary" size="lg" disabled={busy} onClick={download}>
            <Download size={18} aria-hidden />{t('download')}
          </Button>
        </Card>

        <Card className="overflow-x-auto p-0">
          <div className="border-b border-edge px-4 py-3 font-semibold">{t('preview')}</div>
          {preview.loading && !preview.data ? (
            <div className="p-4"><Skeleton className="h-48" /></div>
          ) : preview.error ? (
            <div className="p-4"><ErrorState message={preview.error} onRetry={preview.reload} /></div>
          ) : (preview.data?.length ?? 0) === 0 ? (
            <p className="p-6 text-muted">{t('exportNoRows')}</p>
          ) : (
            <table className="w-full min-w-[640px] text-sm">
              <caption className="sr-only">{t('preview')}</caption>
              <thead>
                <tr className="border-b border-edge text-muted">
                  <th scope="col" className="px-4 py-2 text-start font-medium">ID</th>
                  <th scope="col" className="px-4 py-2 text-start font-medium">{t('colClasse')}</th>
                  <th scope="col" className="px-4 py-2 text-start font-medium">{t('detailGravite')}</th>
                  <th scope="col" className="px-4 py-2 text-start font-medium">{t('colRoute')}</th>
                  <th scope="col" className="px-4 py-2 text-start font-medium">{t('colTime')}</th>
                </tr>
              </thead>
              <tbody>
                {preview.data?.map((d) => (
                  <tr key={d.id} className="border-b border-edge last:border-0">
                    <td className="px-4 py-2 tabular-nums">{d.id}</td>
                    <td className="px-4 py-2"><ClassLabel classe={d.classe} /></td>
                    <td className="px-4 py-2"><SeverityBadge gravite={d.gravite} /></td>
                    <td className="px-4 py-2">{d.route ?? '—'}</td>
                    <td className="px-4 py-2 tabular-nums">{formatDateTime(d.horodatage, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
