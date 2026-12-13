'use client';

import { useState } from 'react';
import { Icon } from '../ui/icon';
import { PageHeader } from '../ui/page-header';
import { HazardLabel, SeverityChip } from '../ui/chips';
import { EmptyState, ErrorState, LoadingBlock } from '../ui/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MODEL_VERSION } from '@/lib/data/config';
import { useDetectionPreview } from '@/lib/data/hooks';
import { dataService } from '@/lib/data/service';
import { useIsPhone } from '@/lib/hooks/ui';
import { useLocale } from '@/lib/i18n/locale-provider';
import type { MessageKey } from '@/lib/i18n/messages';
import { formatPk } from '@/lib/pk';
import { HAZARD_CLASSES, type ExportFilters, type ExportKind, type HazardClass } from '@/lib/types';

type ExportCard = {
  kind: ExportKind;
  icon: string;
  title: MessageKey;
  desc: MessageKey;
  download: MessageKey;
  fileName: string;
  format: string;
};

type GeneratedFile = { rows: number; at: number; format: string };

const EXPORTS: Record<ExportKind, ExportCard> = {
  detections: {
    kind: 'detections',
    icon: 'table_chart',
    title: 'exports.detections.title',
    desc: 'exports.detections.desc',
    download: 'exports.detections.download',
    fileName: 'roadsight-detections-medenine.csv',
    format: 'CSV',
  },
  obstacles: {
    kind: 'obstacles',
    icon: 'pin_drop',
    title: 'exports.obstacles.title',
    desc: 'exports.obstacles.desc',
    download: 'exports.obstacles.download',
    fileName: 'roadsight-obstacles-medenine.geojson',
    format: 'GeoJSON',
  },
};

const KINDS = Object.keys(EXPORTS) as ExportKind[];

const UPCOMING_EXPORTS: readonly { icon: string; title: MessageKey; desc: MessageKey }[] = [
  { icon: 'straighten', title: 'exports.segments.title', desc: 'exports.segments.desc' },
  { icon: 'build', title: 'exports.countermeasures.title', desc: 'exports.countermeasures.desc' },
];

const ALL_CLASSES = 'all';
type ClassFilter = HazardClass | typeof ALL_CLASSES;

async function countRows(kind: ExportKind, blob: Blob): Promise<number> {
  const text = await blob.text();
  if (kind === 'detections') {
    return Math.max(0, text.split('\n').filter((line) => line.trim() !== '').length - 1);
  }
  const collection = JSON.parse(text) as { features?: unknown[] };
  return collection.features?.length ?? 0;
}

export function ExportsPanel() {
  const { t, format } = useLocale();
  const isPhone = useIsPhone();
  const [busyKind, setBusyKind] = useState<ExportKind | null>(null);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const [from, setFrom] = useState('');
  const [classe, setClasse] = useState<ClassFilter>(ALL_CLASSES);
  const [generated, setGenerated] = useState<Partial<Record<ExportKind, GeneratedFile>>>({});

  const filters: ExportFilters = {
    classe: classe === ALL_CLASSES ? undefined : classe,
    date_min: from || undefined,
  };

  async function download(kind: ExportKind) {
    setBusyKind(kind);
    setFailed(false);
    setMessage(t('exports.downloading'));
    try {
      const blob = await dataService.exportFile(kind, filters);
      const rows = await countRows(kind, blob);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = EXPORTS[kind].fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setGenerated((previous) => ({ ...previous, [kind]: { rows, at: Date.now(), format: EXPORTS[kind].format } }));
      setMessage(t('exports.downloaded', { name: EXPORTS[kind].fileName }));
    } catch {
      setFailed(true);
      setMessage(t('exports.failed'));
    } finally {
      setBusyKind(null);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader title={t('exports.title')} />

      <section aria-labelledby="filters-title" className="flex flex-col gap-4 rounded-xl bg-surface-container p-6">
        <div className="flex flex-col gap-1">
          <h2 id="filters-title" className="type-title">
            {t('exports.filters')}
          </h2>
          <p className="type-label text-on-surface-variant">{t('exports.filtersApply')}</p>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="export-from">{t('exports.from')}</Label>
            <Input
              id="export-from"
              type="date"
              lang="fr"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="w-44"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="export-class">{t('exports.class')}</Label>
            <Select value={classe} onValueChange={(value) => value && setClasse(value as ClassFilter)}>
              <SelectTrigger id="export-class" className="min-w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_CLASSES}>{t('exports.allClasses')}</SelectItem>
                {HAZARD_CLASSES.map((hazard) => (
                  <SelectItem key={hazard} value={hazard}>
                    {t(`hazard.${hazard}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {KINDS.map((kind) => {
          const card = EXPORTS[kind];
          const file = generated[kind];
          return (
            <article key={kind} className="flex flex-col gap-4 rounded-xl bg-surface-container p-6">
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
                  <Icon name={card.icon} size={24} />
                </span>
                <div className="flex flex-col gap-1">
                  <h2 className="type-title text-balance">{t(card.title)}</h2>
                  <p className="type-body text-on-surface-variant text-pretty">{t(card.desc)}</p>
                </div>
              </div>
              <div className="flex flex-col gap-1 rounded-lg bg-surface p-3">
                <p className="type-label text-on-surface">
                  {file
                    ? t('exports.generated', {
                        rows: format.number(file.rows),
                        format: file.format,
                        date: format.dateTime(file.at),
                      })
                    : t('exports.noFile')}
                </p>
                <p className="type-label text-on-surface-variant">
                  {t('exports.modelVersion', { version: MODEL_VERSION ?? t('common.notMeasured') })}
                </p>
              </div>
              <Button
                className="self-start"
                disabled={busyKind !== null || isPhone}
                onClick={() => void download(kind)}
              >
                <Icon name="download" size={20} />
                {t(card.download)}
              </Button>
            </article>
          );
        })}
        {UPCOMING_EXPORTS.map((item) => (
          <article key={item.title} className="flex flex-col gap-4 rounded-xl bg-surface-container p-6">
            <div className="flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-surface-container-highest text-on-surface-variant">
                <Icon name={item.icon} size={24} />
              </span>
              <div className="flex flex-col gap-1">
                <h2 className="type-title text-balance">{t(item.title)}</h2>
                <p className="type-body text-on-surface-variant text-pretty">{t(item.desc)}</p>
              </div>
            </div>
            <span className="type-label inline-flex w-fit items-center gap-1.5 rounded-md bg-surface-container-highest px-2.5 py-1 text-on-surface-variant">
              <Icon name="schedule" size={16} />
              {t('exports.soon')}
            </span>
          </article>
        ))}
      </div>

      <p role="status" aria-live="polite" className="type-label text-on-surface-variant">
        {message}
      </p>
      {failed && (
        <p role="alert" className="type-label text-error">
          {t('exports.failed')}
        </p>
      )}

      <section aria-labelledby="preview-title" className="flex flex-col gap-4 rounded-xl bg-surface-container p-6">
        <h2 id="preview-title" className="type-title">
          {t('exports.preview')}
        </h2>
        <ExportPreview classe={filters.classe} dateMin={filters.date_min} />
      </section>
    </div>
  );
}

function ExportPreview({ classe, dateMin }: { classe: HazardClass | undefined; dateMin: string | undefined }) {
  const { t, format } = useLocale();
  const preview = useDetectionPreview({ classe, date_min: dateMin, limit: 10 });

  if (preview.error) return <ErrorState onRetry={() => void preview.mutate()} />;
  if (!preview.data) return <LoadingBlock lines={4} />;
  if (preview.data.length === 0) return <EmptyState icon="filter_alt" title={t('exports.previewEmpty')} />;

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('table.id')}</TableHead>
            <TableHead>{t('table.class')}</TableHead>
            <TableHead>{t('table.severity')}</TableHead>
            <TableHead>{t('table.route')}</TableHead>
            <TableHead>{t('table.pk')}</TableHead>
            <TableHead>{t('table.date')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {preview.data.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="font-mono text-xs">{row.id}</TableCell>
              <TableCell>
                <HazardLabel classe={row.classe} />
              </TableCell>
              <TableCell>
                <SeverityChip severity={row.gravite} />
              </TableCell>
              <TableCell>{row.route}</TableCell>
              <TableCell className="tabular-nums">{formatPk(row.pk)}</TableCell>
              <TableCell className="tabular-nums">{format.dateTime(row.horodatage)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
