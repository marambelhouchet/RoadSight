'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { Icon } from '../ui/icon';
import { HazardLabel, SeverityChip, StarBadge } from '../ui/chips';
import { PageHeader } from '../ui/page-header';
import { EmptyState, ErrorState, LoadingBlock } from '../ui/states';
import { Skeleton } from '@/components/ui/skeleton';
import { useDetectionWindow, useSegments } from '@/lib/data/hooks';
import { severityColor, useChartPalette } from '@/lib/design/palette';
import { formatPk } from '@/lib/pk';
import { useLocale } from '@/lib/i18n/locale-provider';
import {
  DETECTION_STATUSES,
  HAZARD_CLASSES,
  ROUTES,
  SEVERITIES,
  USAGERS,
  type DetectionStatus,
  type HazardClass,
  type Route,
  type Severity,
  type Usager,
} from '@/lib/types';

const HotspotMap = dynamic(() => import('../dashboard/hotspot-map'), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-xl" />,
});

const SELECT_CLASS =
  'type-label h-10 rounded-full border border-outline bg-surface px-4 text-on-surface focus-visible:ring-3 focus-visible:ring-ring/50 outline-none';

/** Carte complète des détections, avec filtres et étoiles par segment (cahier F9, F14). */
export function AdminMapView() {
  const { t, format } = useLocale();
  const palette = useChartPalette();
  const windowData = useDetectionWindow();
  const [route, setRoute] = useState<Route | 'all'>('all');
  const [classe, setClasse] = useState<HazardClass | 'all'>('all');
  const [gravite, setGravite] = useState<Severity | 'all'>('all');
  const [statut, setStatut] = useState<DetectionStatus | 'all'>('all');
  const [usager, setUsager] = useState<Usager>('voiture');
  const segments = useSegments(usager);

  const detections = useMemo(
    () =>
      (windowData.data ?? []).filter(
        (d) =>
          (route === 'all' || d.route === route) &&
          (classe === 'all' || d.classe === classe) &&
          (gravite === 'all' || d.gravite === gravite) &&
          (statut === 'all' || d.statut === statut),
      ),
    [windowData.data, route, classe, gravite, statut],
  );

  const visibleSegments = useMemo(
    () => (segments.data ?? []).filter((s) => route === 'all' || s.route === route),
    [segments.data, route],
  );

  const ready = windowData.data !== undefined;

  return (
    <div className="flex flex-col gap-6 p-3 sm:p-6">
      <PageHeader
        title={t('mapPage.title')}
        subtitle={t('mapPage.sub')}
        actions={
          <span className="type-label rounded-full bg-secondary-container px-4 py-2 font-semibold text-on-secondary-container">
            {t('mapPage.count', { n: format.number(detections.length) })}
          </span>
        }
      />

      <section aria-label={t('mapPage.filters')} className="flex flex-wrap gap-2">
        <select aria-label={t('filter.route')} className={SELECT_CLASS} value={route} onChange={(e) => setRoute(e.target.value as Route | 'all')}>
          <option value="all">{t('filter.all')}</option>
          {ROUTES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select aria-label={t('filter.classe')} className={SELECT_CLASS} value={classe} onChange={(e) => setClasse(e.target.value as HazardClass | 'all')}>
          <option value="all">{t('filter.all')}</option>
          {HAZARD_CLASSES.map((c) => (
            <option key={c} value={c}>{t(`hazard.${c}`)}</option>
          ))}
        </select>
        <select aria-label={t('mapPage.gravite')} className={SELECT_CLASS} value={gravite} onChange={(e) => setGravite(e.target.value as Severity | 'all')}>
          <option value="all">{t('filter.all')}</option>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>{t(`severity.${s}`)}</option>
          ))}
        </select>
        <select aria-label={t('mapPage.statut')} className={SELECT_CLASS} value={statut} onChange={(e) => setStatut(e.target.value as DetectionStatus | 'all')}>
          <option value="all">{t('filter.all')}</option>
          {DETECTION_STATUSES.map((s) => (
            <option key={s} value={s}>{t(`status.${s}`)}</option>
          ))}
        </select>
        <select aria-label={t('filter.usager')} className={SELECT_CLASS} value={usager} onChange={(e) => setUsager(e.target.value as Usager)}>
          {USAGERS.map((u) => (
            <option key={u} value={u}>{t(`usager.${u}`)}</option>
          ))}
        </select>
      </section>

      {windowData.error && <ErrorState onRetry={() => void windowData.mutate()} />}
      {!ready && !windowData.error && <LoadingBlock lines={6} />}

      {ready && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <section aria-label={t('map.title')} className="h-[65vh] min-h-96 overflow-hidden rounded-3xl bg-surface-container">
            {detections.length === 0 ? (
              <EmptyState icon="map" title={t('map.noHotspots')} />
            ) : (
              <HotspotMap
                segments={visibleSegments}
                detections={detections}
                palette={palette}
                describe={(d) => `${t(`hazard.${d.classe}`)} · ${d.route} · PK ${formatPk(d.pk)}`}
              />
            )}
          </section>

          <aside aria-label={t('map.legend')} className="flex flex-col gap-4 rounded-3xl bg-surface-container p-5">
            <h2 className="type-title">{t('map.legend')}</h2>
            <ul className="flex flex-col gap-2">
              {SEVERITIES.map((s) => (
                <li key={s} className="flex items-center gap-3">
                  <span className="size-3 rounded-full" style={{ background: severityColor(palette, s) }} aria-hidden />
                  <SeverityChip severity={s} />
                </li>
              ))}
            </ul>
            <h3 className="type-label font-semibold text-on-surface-variant">{t('map.stars')}</h3>
            <p className="type-label text-on-surface-variant">{t('map.starsNote')}</p>
            <ul className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <li key={n}>
                  <StarBadge value={n} />
                </li>
              ))}
            </ul>
            <p className="type-label flex items-start gap-2 text-on-surface-variant">
              <Icon name="info" size={20} />
              {t('map.disclaimer')}
            </p>
            <h3 className="type-label font-semibold text-on-surface-variant">{t('mapPage.list')}</h3>
            <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
              {detections.slice(0, 50).map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 hover:bg-surface">
                  <HazardLabel classe={d.classe} />
                  <span className="type-label tabular-nums text-on-surface-variant">{d.route} · {formatPk(d.pk)}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
