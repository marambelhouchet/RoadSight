'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { useT } from '@/lib/i18n';
import type { Dict } from '@/lib/dict';
import { useAsync } from '@/lib/hooks';
import { data } from '@/lib/data';
import { CLASSES, GRAVITES, ROUTES, USAGERS, type Classe, type Gravite, type Role, type Usager } from '@/lib/domain';
import { Card, Select, Field, Notice, Skeleton, ErrorState, Badge } from './ui';
import { DetectionSheet } from './DetectionSheet';
import { StarRating } from './StarRating';
import { SeverityBadge, ClassLabel } from './Severity';

const MapView = dynamic(() => import('./MapView'), {
  ssr: false,
  loading: () => <Skeleton className="h-[min(70vh,640px)] w-full" />,
});

type StarGroup = 'all' | '12' | '3' | '45';

const USAGER_KEY: Record<Usager, keyof Dict> = { voiture: 'usVoiture', moto: 'usMoto', velo: 'usVelo', pieton: 'usPieton' };
const GRAVITE_KEY: Record<Gravite, keyof Dict> = { elevee: 'sevElevee', moyenne: 'sevMoyenne', faible: 'sevFaible' };

export function MapClient({ role }: { role: Role }) {
  const t = useT();
  const [classe, setClasse] = useState<Classe | ''>('');
  const [gravite, setGravite] = useState<Gravite | ''>('');
  const [days, setDays] = useState<'' | '7' | '30'>('');
  const [route, setRoute] = useState<string>('');
  const [usager, setUsager] = useState<Usager>('voiture');
  const [starGroup, setStarGroup] = useState<StarGroup>('all');
  const [showSegments, setShowSegments] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const dateMin = days ? new Date(Date.now() - Number(days) * 86400000).toISOString() : undefined;

  const dets = useAsync(
    () => data.detections({ classe, gravite, date_min: dateMin, limit: 500 }),
    [classe, gravite, dateMin],
  );
  const segs = useAsync(() => data.segments(usager), [usager]);

  const visibleDets = useMemo(
    () => (dets.data ?? []).filter((d) => !route || d.route === route),
    [dets.data, route],
  );
  const visibleSegs = useMemo(() => {
    const all = segs.data ?? [];
    return all
      .filter((s) => !route || s.route === route)
      .filter((s) => {
        if (starGroup === '12') return s.etoiles <= 2;
        if (starGroup === '3') return s.etoiles === 3;
        if (starGroup === '45') return s.etoiles >= 4;
        return true;
      });
  }, [segs.data, route, starGroup]);

  const selected = visibleDets.find((d) => d.id === selectedId);

  return (
    <div className="grid gap-6">
      {role === 'admin' && (
        <div className="md:hidden">
          <Notice tone="info">{t('stateMobileAdmin')}</Notice>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)_340px]">
        <Card className="grid h-fit content-start gap-4">
          <h2 className="font-semibold">{t('mapFilters')}</h2>
          <Field label={t('fClasse')}>
            <Select value={classe} onChange={(e) => setClasse(e.target.value as Classe | '')}>
              <option value="">{t('all')}</option>
              {CLASSES.map((c) => <option key={c} value={c}>{t(`cls_${c}` as const)}</option>)}
            </Select>
          </Field>
          <Field label={t('fGravite')}>
            <Select value={gravite} onChange={(e) => setGravite(e.target.value as Gravite | '')}>
              <option value="">{t('all')}</option>
              {GRAVITES.map((g) => <option key={g} value={g}>{t(GRAVITE_KEY[g])}</option>)}
            </Select>
          </Field>
          <Field label={t('fDate')}>
            <Select value={days} onChange={(e) => setDays(e.target.value as '' | '7' | '30')}>
              <option value="">{t('all')}</option>
              <option value="7">7</option>
              <option value="30">30</option>
            </Select>
          </Field>
          <Field label={t('fRoute')}>
            <Select value={route} onChange={(e) => setRoute(e.target.value)}>
              <option value="">{t('all')}</option>
              {ROUTES.map((r) => <option key={r} value={r}>{r}</option>)}
            </Select>
          </Field>
          <hr className="border-edge" />
          <Field label={t('fUsager')}>
            <Select value={usager} onChange={(e) => setUsager(e.target.value as Usager)}>
              {USAGERS.map((u) => <option key={u} value={u}>{t(USAGER_KEY[u])}</option>)}
            </Select>
          </Field>
          <Field label={t('fEtoiles')}>
            <Select value={starGroup} onChange={(e) => setStarGroup(e.target.value as StarGroup)}>
              <option value="all">{t('etoilesAll')}</option>
              <option value="12">{t('etoiles12')}</option>
              <option value="3">{t('etoiles3')}</option>
              <option value="45">{t('etoiles45')}</option>
            </Select>
          </Field>
          <label className="flex min-h-[44px] items-center gap-3">
            <input type="checkbox" className="h-5 w-5 accent-[var(--info)]" checked={showSegments} onChange={(e) => setShowSegments(e.target.checked)} />
            <span className="text-sm font-medium">{t('showSegments')}</span>
          </label>
          <div className="grid gap-2 border-t border-edge pt-4 text-sm" aria-label={t('legendTitle')}>
            <p className="font-semibold">{t('legendTitle')}</p>
            <p className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[#c0392b]" aria-hidden />{t('legElevee')}</p>
            <p className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[#e67e22]" aria-hidden />{t('legMoyenne')}</p>
            <p className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[#2e8b57]" aria-hidden />{t('legFaible')}</p>
          </div>
        </Card>

        <section className="grid content-start gap-4" aria-label={t('mapTitle')}>
          <div className="flex flex-wrap gap-3">
            <Badge tone="neutral">{t('counterObstacles')} : <span className="ms-1 tabular-nums">{visibleDets.length}</span></Badge>
            {showSegments && (
              <Badge tone="neutral">{t('counterSegments')} : <span className="ms-1 tabular-nums">{visibleSegs.length}</span></Badge>
            )}
          </div>
          {dets.error && <ErrorState message={dets.error} onRetry={dets.reload} />}
          {dets.loading && !dets.data ? (
            <Skeleton className="h-[min(70vh,640px)] w-full" />
          ) : (
            <MapView
              detections={visibleDets}
              segments={showSegments ? visibleSegs : null}
              selectedId={selectedId}
              onSelect={setSelectedId}
              label={t('mapTitle')}
            />
          )}
          <p className="text-xs text-muted">{t('estimateDisclaimer')}</p>
          {showSegments && (
            <div className="flex flex-wrap items-center gap-3 text-sm" aria-label={t('starScaleTitle')}>
              {[1, 2, 3, 4, 5].map((n) => <StarRating key={n} value={n} size={14} />)}
            </div>
          )}

          <details className="rounded-card border border-edge bg-surface p-4">
            <summary className="cursor-pointer font-semibold">{t('mapTitle')} ({visibleDets.length})</summary>
            <ul className="mt-3 grid max-h-72 gap-1 overflow-auto">
              {visibleDets.slice(0, 100).map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(d.id)}
                    aria-pressed={d.id === selectedId}
                    className="flex w-full min-h-[44px] items-center justify-between gap-3 rounded-input px-3 text-start hover:bg-bg aria-pressed:bg-bg"
                  >
                    <span className="flex items-center gap-2"><SeverityBadge gravite={d.gravite} /><ClassLabel classe={d.classe} /></span>
                    <span className="text-sm text-muted">{d.route}</span>
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </section>

        <Card className="h-fit lg:sticky lg:top-24">
          <h2 className="mb-4 font-semibold">{t('detailTitle')}</h2>
          <DetectionSheet
            detection={selected}
            role={role}
            onChanged={() => dets.reload()}
          />
        </Card>
      </div>
    </div>
  );
}
