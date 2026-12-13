'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Icon } from '../ui/icon';
import { ChartLegend } from '../ui/chart-legend';
import type { CardStatus } from '../ui/chart-card';
import { EmptyState, ErrorState, LoadingBlock } from '../ui/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { severityColor, useChartPalette } from '@/lib/design/palette';
import { useLocale } from '@/lib/i18n/locale-provider';
import { severityTotals, validatedHotspots } from '@/lib/metrics';
import { SEVERITIES, type Detection, type Segment } from '@/lib/types';
import { cn } from '@/lib/utils';

const HotspotMap = dynamic(() => import('./hotspot-map'), {
  ssr: false,
  loading: () => <Skeleton className="h-80 w-full rounded-lg" />,
});

type Props = {
  segments: Segment[] | undefined;
  detections: Detection[];
  now: number;
  status: CardStatus;
  onRetry: () => void;
  className?: string;
};

export function HotspotCard({ segments, detections, now, status, onRetry, className }: Props) {
  const { t, format } = useLocale();
  const palette = useChartPalette();
  const hotspots = validatedHotspots(detections, now);
  const totals = severityTotals(hotspots);
  const summary = t('map.summary', {
    n: format.number(hotspots.length),
    elevee: format.number(totals.elevee),
    moyenne: format.number(totals.moyenne),
    faible: format.number(totals.faible),
  });

  return (
    <section
      aria-labelledby="hotspot-title"
      className={cn('flex min-w-0 flex-col gap-4 rounded-xl bg-surface-container p-6', className)}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="hotspot-title" className="type-title text-balance">
            {t('map.title')}
          </h2>
          <p className="type-label text-on-surface-variant text-pretty">{t('map.sub')}</p>
        </div>
        <Button variant="outline" size="sm" render={<Link href="/admin/map" />}>
          <Icon name="map" size={20} />
          {t('map.open')}
        </Button>
      </header>

      {status === 'loading' && <LoadingBlock lines={4} />}
      {status === 'error' && <ErrorState onRetry={onRetry} />}
      {status === 'ready' && hotspots.length === 0 && <EmptyState icon="map" title={t('map.noHotspots')} />}
      {status === 'ready' && hotspots.length > 0 && segments && (
        <>
          <div role="img" aria-label={summary} className="h-80 w-full overflow-hidden rounded-lg">
            <HotspotMap
              segments={segments}
              detections={hotspots}
              palette={palette}
              describe={(detection) =>
                `${t(`hazard.${detection.classe}`)} · ${detection.route} · PK ${format.number(detection.pk, 2)}`
              }
            />
          </div>
          <ChartLegend
            items={SEVERITIES.map((s) => ({
              label: t(`severity.${s}`),
              color: severityColor(palette, s),
              value: format.number(totals[s]),
            }))}
          />
        </>
      )}
      <p className="sr-only">{summary}</p>
      <p className="type-label text-on-surface-variant">{t('map.legend')}</p>
    </section>
  );
}
