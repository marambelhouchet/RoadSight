'use client';

import { useMemo } from 'react';
import { Activity, CheckCircle2, ClipboardCheck, Clock3, Route, Users, XCircle, Radar } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useT, useI18n } from '@/lib/i18n';
import { useAsync } from '@/lib/hooks';
import { data } from '@/lib/data';
import { CLASSES, COUNTERMEASURES, ROUTES, USAGERS, STAR_COLORS, GRAVITE_COLORS, type Detection, type Segment, type Usager } from '@/lib/domain';
import type { Dict } from '@/lib/dict';
import { formatNumber, formatDT } from '@/lib/format';
import { Card, ErrorState, KpiCard, Skeleton, PageHeader } from './ui';
import { ChartCard } from './ChartCard';

const CLASS_COLORS = ['#be123c', '#f59e0b', '#64748b', '#7c3aed', '#0f766e', '#ea580c'];
const USAGER_KEY: Record<Usager, keyof Dict> = { voiture: 'usVoiture', moto: 'usMoto', velo: 'usVelo', pieton: 'usPieton' };
const UNIT_KEY: Record<string, keyof Dict> = {
  per_km_side: 'uPerKmSide', per_km: 'uPerKm', per_unit: 'uPerUnit', per_intersection: 'uPerIntersection',
  per_km_side_lt1: 'uPerKmSideLt', per_km_side_gt1: 'uPerKmSideGt',
};
const CM_KEY: Record<string, keyof Dict> = {
  cm_obstacles: 'cmObstacles', cm_barrier: 'cmBarrier', cm_shoulder: 'cmShoulder', cm_shoulder_wide: 'cmShoulderWide',
  cm_median: 'cmMedian', cm_posts: 'cmPosts', cm_sidewalk: 'cmSidewalk', cm_crossing: 'cmCrossing',
  cm_refuge: 'cmRefuge', cm_roundabout: 'cmRoundabout', cm_leftturn: 'cmLeftturn',
};

export function AdminDashboard() {
  const t = useT();
  const { lang } = useI18n();
  const stats = useAsync(() => data.stats(), []);
  const dets = useAsync(() => data.detections({ limit: 1000 }), []);
  const segs = useAsync(async () => {
    const entries = await Promise.all(USAGERS.map(async (u) => [u, await data.segments(u)] as const));
    return Object.fromEntries(entries) as Record<Usager, Segment[]>;
  }, []);

  const loading = stats.loading || dets.loading || segs.loading;
  const error = stats.error || dets.error || segs.error;
  const reloadAll = () => { stats.reload(); dets.reload(); segs.reload(); };

  const daily = useMemo(() => buildDaily(dets.data ?? []), [dets.data]);
  const byClass = useMemo(() => CLASSES.map((c, i) => ({
    name: t(`cls_${c}` as const),
    value: (dets.data ?? []).filter((d) => d.classe === c).length,
    fill: CLASS_COLORS[i],
  })), [dets.data, t]);
  const byRoute = useMemo(() => ROUTES.map((r) => {
    const rows = (dets.data ?? []).filter((d) => d.route === r);
    return {
      route: r,
      elevee: rows.filter((d) => d.gravite === 'elevee').length,
      moyenne: rows.filter((d) => d.gravite === 'moyenne').length,
      faible: rows.filter((d) => d.gravite === 'faible').length,
    };
  }), [dets.data]);
  const starsByUsager = useMemo(() => USAGERS.map((u) => {
    const list = segs.data?.[u] ?? [];
    const row: Record<string, string | number> = { usager: t(USAGER_KEY[u]) };
    for (let n = 1; n <= 5; n++) row[`s${n}`] = list.filter((s) => s.etoiles === n).length;
    return row;
  }), [segs.data, t]);

  const s = stats.data;

  return (
    <div className="grid gap-8">
      <PageHeader eyebrow={t('sectionSupervision')} title={t('dashTitle')} subtitle={t('dashSub')} />

      {error && <ErrorState message={error} onRetry={reloadAll} />}

      <section aria-label={t('dashTitle')} className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {!s ? (
          Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28" />)
        ) : (
          <>
            <KpiCard icon={Radar} label={t('kpiTotal')} value={formatNumber(s.detections, lang)} />
            <KpiCard icon={Clock3} tone="warn" label={t('kpiPending')} value={formatNumber(s.a_valider, lang)} />
            <KpiCard icon={CheckCircle2} tone="success" label={t('kpiValid')} value={formatNumber(s.valides, lang)} />
            <KpiCard icon={XCircle} tone="danger" label={t('kpiRejected')} value={formatNumber(s.rejetes, lang)} />
            <KpiCard icon={Users} tone="info" label={t('kpiUsers')} value={formatNumber(s.utilisateurs, lang)} />
            <KpiCard icon={Activity} label={t('kpiSessions')} value={formatNumber(s.sessions, lang)} />
            <KpiCard icon={Route} label={t('kpiKm')} value={formatNumber(s.km, lang, 1)} />
          </>
        )}
      </section>

      {loading && !dets.data ? (
        <Skeleton className="h-96" />
      ) : (
        <section aria-label={t('chartDaily')} className="grid gap-6 lg:grid-cols-2">
          <ChartCard
            title={t('chartDaily')}
            columns={[{ key: 'date', label: t('colDate') }, { key: 'count', label: t('kpiTotal') }]}
            rows={daily.map((d) => ({ date: d.label, count: d.count }))}
          >
            <ResponsiveContainer>
              <LineChart data={daily} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="var(--edge)" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} interval={4} />
                <YAxis stroke="var(--muted)" fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="var(--primary)" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title={t('chartClasses')}
            columns={[{ key: 'name', label: t('fClasse') }, { key: 'value', label: t('kpiTotal') }]}
            rows={byClass.map((c) => ({ name: c.name, value: c.value }))}
          >
            <ResponsiveContainer>
              <PieChart>
                <Pie data={byClass} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2}>
                  {byClass.map((c) => <Cell key={c.name} fill={c.fill} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title={t('chartGravite')}
            columns={[
              { key: 'route', label: t('fRoute') },
              { key: 'elevee', label: t('sevElevee') },
              { key: 'moyenne', label: t('sevMoyenne') },
              { key: 'faible', label: t('sevFaible') },
            ]}
            rows={byRoute}
          >
            <ResponsiveContainer>
              <BarChart data={byRoute} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="var(--edge)" strokeDasharray="3 3" />
                <XAxis dataKey="route" stroke="var(--muted)" fontSize={12} />
                <YAxis stroke="var(--muted)" fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="elevee" name={t('sevElevee')} stackId="g" fill={GRAVITE_COLORS.elevee} />
                <Bar dataKey="moyenne" name={t('sevMoyenne')} stackId="g" fill={GRAVITE_COLORS.moyenne} />
                <Bar dataKey="faible" name={t('sevFaible')} stackId="g" fill={GRAVITE_COLORS.faible} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title={t('chartStars')}
            columns={[
              { key: 'usager', label: t('fUsager') },
              ...[1, 2, 3, 4, 5].map((n) => ({ key: `s${n}`, label: `${n} ★` })),
            ]}
            rows={starsByUsager}
          >
            <ResponsiveContainer>
              <BarChart data={starsByUsager} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid stroke="var(--edge)" strokeDasharray="3 3" />
                <XAxis type="number" stroke="var(--muted)" fontSize={12} allowDecimals={false} />
                <YAxis type="category" dataKey="usager" stroke="var(--muted)" fontSize={12} width={90} />
                <Tooltip />
                <Legend />
                {[1, 2, 3, 4, 5].map((n) => (
                  <Bar key={n} dataKey={`s${n}`} name={`${n} ★`} stackId="s" fill={STAR_COLORS[n]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </section>
      )}

      <section aria-labelledby="prio-title" className="grid gap-4">
        <div>
          <h2 id="prio-title" className="text-xl font-semibold">{t('prioTitle')}</h2>
          <p className="text-muted">{t('prioSub')}</p>
        </div>
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-edge text-muted">
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('cmName')}</th>
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('cmCost')}</th>
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('cmUnit')}</th>
              </tr>
            </thead>
            <tbody>
              {COUNTERMEASURES.map((c) => (
                <tr key={c.key} className="border-b border-edge last:border-0">
                  <td className="px-4 py-3">{t(CM_KEY[c.key])}</td>
                  <td className="px-4 py-3 tabular-nums">{formatDT(c.amount, lang)}</td>
                  <td className="px-4 py-3 text-muted">{t(UNIT_KEY[c.unit])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <p className="text-xs text-muted">{t('cmNote')}</p>
        <p className="text-xs text-muted">{t('estimateDisclaimer')}</p>
      </section>
    </div>
  );
}

function buildDaily(rows: Detection[]) {
  const days: { key: string; label: string; count: number }[] = [];
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    days.push({ key: d.toISOString().slice(0, 10), label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`, count: 0 });
  }
  const index = new Map(days.map((d) => [d.key, d]));
  for (const r of rows) {
    const k = new Date(r.horodatage).toISOString().slice(0, 10);
    const hit = index.get(k);
    if (hit) hit.count++;
  }
  return days;
}

