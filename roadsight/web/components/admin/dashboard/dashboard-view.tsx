'use client';

import { useMemo, useState } from 'react';
import { Icon } from '../ui/icon';
import type { CardStatus } from '../ui/chart-card';
import { EmptyState } from '../ui/states';
import { AnalysisFilterBar } from './analysis-filter-bar';
import { DashboardHero } from './dashboard-hero';
import { KpiOverview } from './kpi/kpi-overview';
import { DailySeverityChart } from './charts/daily-severity-chart';
import { ConfidenceHistogramChart } from './charts/confidence-histogram-chart';
import { StarDistributionChart } from './charts/star-distribution-chart';
import { HazardMatrixChart } from './charts/hazard-matrix-chart';
import { PriorityTable } from './priority-table';
import { HotspotCard } from './hotspot-card';
import { ValidatedDetectionsTable } from './validated-detections-table';
import { DEFAULT_FILTERS, filterDetections, resolveRange, type AnalysisFilters } from '@/lib/analysis';
import { useAllSegments, useDetectionWindow, useRevalidateAdmin, useStats } from '@/lib/data/hooks';
import { useLocale } from '@/lib/i18n/locale-provider';
import { validatedHotspots } from '@/lib/metrics';
import { USAGERS, type Detection, type Usager } from '@/lib/types';

function statusOf(data: unknown, error: unknown): CardStatus {
  if (error) return 'error';
  return data ? 'ready' : 'loading';
}

export function DashboardView() {
  const { t } = useLocale();
  const [now] = useState(() => Date.now());
  const [usager, setUsager] = useState<Usager>('voiture');
  const [filters, setFilters] = useState<AnalysisFilters>(DEFAULT_FILTERS);
  const stats = useStats();
  const detectionWindow = useDetectionWindow();
  const segments = useAllSegments();
  const retry = useRevalidateAdmin();

  const detections = useMemo<Detection[]>(() => detectionWindow.data ?? [], [detectionWindow.data]);
  const range = useMemo(() => resolveRange(filters, detections, now), [filters, detections, now]);
  const selection = useMemo(() => filterDetections(detections, filters, range), [detections, filters, range]);
  const validated = useMemo(() => validatedHotspots(detections, now), [detections, now]);

  const statsStatus = statusOf(stats.data, stats.error);
  const windowStatus = statusOf(detectionWindow.data, detectionWindow.error);
  const segmentsReady = USAGERS.every((u) => segments.data[u] !== undefined);
  const segmentsStatus: CardStatus = segments.error ? 'error' : segmentsReady ? 'ready' : 'loading';
  const priorityStatus: CardStatus = windowStatus !== 'ready' ? windowStatus : segmentsStatus;

  function updateFilters(patch: Partial<AnalysisFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
  }

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <DashboardHero usager={usager} onUsagerChange={setUsager} />

      <KpiOverview
        stats={stats.data}
        statsStatus={statsStatus}
        detections={detections}
        windowStatus={windowStatus}
        segments={segments.data}
        segmentsStatus={segmentsStatus}
        now={now}
        onRetry={retry}
      />

      <section aria-labelledby="analysis-title" className="flex min-w-0 flex-col gap-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-secondary-container text-on-secondary-container">
            <Icon name="monitoring" size={24} />
          </span>
          <h2 id="analysis-title" className="type-headline">
            {t('dash.analysis')}
          </h2>
        </div>

        <AnalysisFilterBar value={filters} onChange={updateFilters} onReset={() => setFilters(DEFAULT_FILTERS)} />

        {windowStatus === 'ready' && selection.length === 0 && (
          <EmptyState icon="filter_alt" title={t('filter.empty')} />
        )}

        <div className="grid gap-6 xl:grid-cols-12">
          <DailySeverityChart
            className="xl:col-span-8"
            detections={selection}
            range={range}
            granularity={filters.granularity}
            status={windowStatus}
            onRetry={retry}
          />
          <ConfidenceHistogramChart
            className="xl:col-span-4"
            detections={selection}
            status={windowStatus}
            onRetry={retry}
          />
          <StarDistributionChart
            className="xl:col-span-6"
            segments={segments.data}
            selectedUsager={usager}
            onSelectUsager={setUsager}
            status={segmentsStatus}
            onRetry={retry}
          />
          <HazardMatrixChart className="xl:col-span-6" detections={selection} status={windowStatus} onRetry={retry} />
        </div>
      </section>

      <section aria-label={t('prio.title')} className="grid gap-6 xl:grid-cols-12">
        <PriorityTable
          className="xl:col-span-12"
          segments={segments.data[usager]}
          detections={detections}
          usager={usager}
          status={priorityStatus}
          onRetry={retry}
        />
        <HotspotCard
          className="xl:col-span-12"
          segments={segments.data.voiture}
          detections={detections}
          now={now}
          status={priorityStatus}
          onRetry={retry}
        />
      </section>

      <ValidatedDetectionsTable detections={validated} status={windowStatus} onRetry={retry} />
    </div>
  );
}
