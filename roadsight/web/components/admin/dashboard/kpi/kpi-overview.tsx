'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Icon } from '../../ui/icon';
import { SegmentedControl } from '../../ui/segmented-control';
import type { CardStatus } from '../../ui/chart-card';
import { ErrorState } from '../../ui/states';
import { Skeleton } from '@/components/ui/skeleton';
import { bandColor, statusColor, useChartPalette } from '@/lib/design/palette';
import { useCountUp } from '@/lib/hooks/ui';
import { bandLabelKey, USAGER_LABEL } from '@/lib/i18n/labels';
import { useLocale } from '@/lib/i18n/locale-provider';
import type { MessageKey } from '@/lib/i18n/messages';
import {
  THRESHOLDS,
  buildKpiInsights,
  coverageByUsager,
  levelAbove,
  levelBelow,
  type KpiLevel,
  type KpiPeriod,
} from '@/lib/kpi-insights';
import { CONFIDENCE_TARGET, validationRates } from '@/lib/metrics';
import { segmentCoverage } from '@/lib/segments';
import type { Detection, Segment, Stats, Usager } from '@/lib/types';
import { cn } from '@/lib/utils';
import {
  BulletScale,
  DeltaChip,
  InfoTip,
  LevelDot,
  LevelPill,
  RadialGauge,
  Sparkline,
  StackedBar,
} from './kpi-primitives';

const BAND_RANGE = { validated: '≥ 0,80', check: '0,60–0,80', manual: '< 0,60' } as const;

type Props = {
  stats: Stats | undefined;
  statsStatus: CardStatus;
  detections: Detection[];
  windowStatus: CardStatus;
  segments: Record<Usager, Segment[] | undefined>;
  segmentsStatus: CardStatus;
  now: number;
  onRetry: () => void;
};

function Body({ status, onRetry, children }: { status: CardStatus; onRetry: () => void; children: React.ReactNode }) {
  if (status === 'loading') {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-10 w-1/2 rounded-md" />
        <Skeleton className="h-14 w-full rounded-md" />
      </div>
    );
  }
  if (status === 'error') return <ErrorState onRetry={onRetry} />;
  return <>{children}</>;
}

function Counter({ value, format }: { value: number; format: (v: number) => string }) {
  const shown = useCountUp(value);
  return <>{format(shown ?? value)}</>;
}

function Tile({
  label,
  level,
  tip,
  status,
  onRetry,
  children,
  className,
}: {
  label: string;
  level: KpiLevel;
  tip: React.ReactNode;
  status: CardStatus;
  onRetry: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        'group flex min-w-0 flex-col gap-4 rounded-2xl border border-outline bg-surface-container-low p-5 transition-colors duration-300 hover:border-outline-strong hover:bg-surface-container',
        className,
      )}
    >
      <header className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <h3 className="type-label font-semibold text-on-surface-variant text-balance">{label}</h3>
          <InfoTip label={label}>{tip}</InfoTip>
        </div>
        {status === 'ready' && <LevelPill level={level} />}
      </header>
      <Body status={status} onRetry={onRetry}>
        {children}
      </Body>
    </article>
  );
}

function Headline({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
      <p className="text-4xl leading-none font-semibold tracking-tight text-on-surface tabular-nums">{children}</p>
      {aside}
    </div>
  );
}

function Panel({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-5 rounded-2xl border border-outline bg-surface-container-low p-5">
      <header className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-container-high text-on-surface">
          <Icon name={icon} size={20} />
        </span>
        <div className="flex min-w-0 flex-col">
          <h3 className="type-title">{title}</h3>
          <p className="type-label font-normal text-on-surface-variant text-pretty">{subtitle}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

function LegendRow({ color, label, value, share }: { color: string; label: string; value: string; share: string }) {
  return (
    <li className="type-label flex items-center gap-2">
      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} />
      <span className="min-w-0 flex-1 truncate text-on-surface">{label}</span>
      <span className="font-semibold tabular-nums text-on-surface">{value}</span>
      <span className="w-10 text-end tabular-nums text-on-surface-variant">{share}</span>
    </li>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-surface-container px-3 py-2.5">
      <dt className="type-label font-normal text-on-surface-variant">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums text-on-surface">{value}</dd>
    </div>
  );
}

export function KpiOverview({
  stats,
  statsStatus,
  detections,
  windowStatus,
  segments,
  segmentsStatus,
  now,
  onRetry,
}: Props) {
  const { t, format } = useLocale();
  const palette = useChartPalette();
  const [period, setPeriod] = useState<KpiPeriod>(30);

  const insights = useMemo(() => buildKpiInsights(detections, period, now), [detections, period, now]);
  const coverage = segmentsStatus === 'ready' ? segmentCoverage(segments) : null;
  const usagerCoverage = useMemo(() => coverageByUsager(segments), [segments]);
  const coverageShare = coverage && coverage.total > 0 ? coverage.evaluated / coverage.total : null;

  const pending = stats?.a_valider ?? null;
  const rejection = stats ? validationRates(stats).rejection : null;

  const levels: Record<'pending' | 'rejection' | 'confidence' | 'coverage', KpiLevel> = {
    pending: statsStatus === 'ready' ? levelAbove(pending, THRESHOLDS.pending.warning, THRESHOLDS.pending.critical) : 'unknown',
    rejection:
      statsStatus === 'ready'
        ? levelAbove(rejection, THRESHOLDS.rejection.warning, THRESHOLDS.rejection.critical)
        : 'unknown',
    confidence:
      windowStatus === 'ready'
        ? levelBelow(insights.confidence, THRESHOLDS.confidence.warning, THRESHOLDS.confidence.critical)
        : 'unknown',
    coverage:
      segmentsStatus === 'ready'
        ? levelBelow(coverageShare, THRESHOLDS.coverage.warning, THRESHOLDS.coverage.critical)
        : 'unknown',
  };
  const levelCounts = Object.values(levels).reduce(
    (acc, level) => ({ ...acc, [level]: acc[level] + 1 }),
    { normal: 0, warning: 0, critical: 0, unknown: 0 } as Record<KpiLevel, number>,
  );
  const overall: KpiLevel =
    levelCounts.critical > 0 ? 'critical' : levelCounts.warning > 0 ? 'warning' : levelCounts.unknown === 4 ? 'unknown' : 'normal';

  const periodLabel = t(period === 7 ? 'period.7' : 'period.30');
  const signed = (value: number, fmt: (v: number) => string) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${fmt(Math.abs(value))}`;
  const points = (value: number) => t('kpi.points', { value: format.number(value * 100, 1) });
  const noComparison = <span className="type-label text-on-surface-variant">{t('kpi.noComparison')}</span>;
  const thresholdTip = (warning: string, critical: string) => (
    <span className="text-on-surface-variant">{t('kpi.thresholds', { warning, critical })}</span>
  );
  const percentOf = (part: number, whole: number) => (whole > 0 ? format.percent(part / whole) : '–');

  const LEVEL_NAMES: [KpiLevel, MessageKey][] = [
    ['normal', 'kpi.level.normal'],
    ['warning', 'kpi.level.warning'],
    ['critical', 'kpi.level.critical'],
  ];
  const flowTotal = insights.inflowTotal;
  const bandTotal = insights.bands.validated + insights.bands.check + insights.bands.manual;

  return (
    <section aria-labelledby="kpi-title" className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-outline bg-surface-container p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="kpi-title" className="type-headline">
              {t('kpi.overview.title')}
            </h2>
            <LevelPill level={overall} />
          </div>
          <p className="type-label font-normal text-on-surface-variant text-pretty">
            {t('kpi.overview.sub', { period: periodLabel })}
          </p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label={t('kpi.health.title')}>
            {LEVEL_NAMES.map(([level, key]) => (
              <li key={level} className="type-label flex items-center gap-1.5 text-on-surface">
                <LevelDot level={level} />
                <span className="font-bold tabular-nums">{levelCounts[level]}</span>
                <span className="text-on-surface-variant">{t(key)}</span>
              </li>
            ))}
          </ul>
        </div>
        <SegmentedControl<'7' | '30'>
          label={t('kpi.period.label')}
          value={String(period) as '7' | '30'}
          onChange={(value) => setPeriod(Number(value) as KpiPeriod)}
          options={[
            { value: '7', label: t('kpi.period.7') },
            { value: '30', label: t('kpi.period.30') },
          ]}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <Tile
          label={t('kpi.pending.label')}
          level={levels.pending}
          status={statsStatus}
          onRetry={onRetry}
          tip={
            <>
              <span>{t('kpi.pending.def')}</span>
              {thresholdTip(format.number(THRESHOLDS.pending.warning), format.number(THRESHOLDS.pending.critical))}
            </>
          }
        >
          <Headline
            aside={
              <Link
                href="/admin/review"
                className="type-label mb-0.5 inline-flex items-center gap-0.5 font-semibold text-primary underline-offset-4 hover:underline"
              >
                {t('kpi.pending.open')}
                <Icon name="arrow_forward" size={16} className="rtl:rotate-180" />
              </Link>
            }
          >
            {pending === null ? t('common.notMeasured') : <Counter value={pending} format={(v) => format.number(Math.round(v))} />}
          </Headline>
          <BulletScale
            label={t('kpi.pending.label')}
            value={pending}
            max={Math.max(THRESHOLDS.pending.critical * 1.5, pending ?? 0)}
            zones={[
              { to: THRESHOLDS.pending.warning, level: 'normal' },
              { to: THRESHOLDS.pending.critical, level: 'warning' },
              { to: Number.POSITIVE_INFINITY, level: 'critical' },
            ]}
            target={THRESHOLDS.pending.critical}
            format={(v) => format.number(Math.round(v))}
          />
          {windowStatus === 'ready' && (
            <Sparkline
              data={insights.inflow}
              color={palette.tertiary}
              label={t('kpi.spark.inflow', { n: format.number(insights.inflowTotal), period: periodLabel })}
              format={(v) => format.number(v)}
            />
          )}
        </Tile>

        <Tile
          label={t('kpi.rejection.label')}
          level={levels.rejection}
          status={statsStatus}
          onRetry={onRetry}
          tip={
            <>
              <span>{t('kpi.rejection.def')}</span>
              {thresholdTip(format.percent(THRESHOLDS.rejection.warning), format.percent(THRESHOLDS.rejection.critical))}
            </>
          }
        >
          <Headline
            aside={
              insights.rejectionDelta === null ? null : (
                <DeltaChip
                  text={signed(insights.rejectionDelta, (v) => points(v))}
                  favourable={insights.rejectionDelta === 0 ? null : insights.rejectionDelta < 0}
                />
              )
            }
          >
            {rejection === null ? t('common.notMeasured') : <Counter value={rejection} format={format.percent} />}
          </Headline>
          <p className="type-label text-on-surface-variant">
            {insights.periodRejection === null
              ? t('kpi.rejection.globalOnly')
              : t('kpi.rejection.period', { value: format.percent(insights.periodRejection), period: periodLabel })}
          </p>
          <BulletScale
            label={t('kpi.rejection.label')}
            value={rejection}
            max={0.6}
            zones={[
              { to: THRESHOLDS.rejection.warning, level: 'normal' },
              { to: THRESHOLDS.rejection.critical, level: 'warning' },
              { to: 1, level: 'critical' },
            ]}
            format={format.percent}
          />
          {windowStatus === 'ready' && (
            <Sparkline
              data={insights.rejectionDaily}
              color={palette.error}
              label={t('kpi.spark.rejection')}
              format={format.percent}
              reference={THRESHOLDS.rejection.warning}
              domain={[0, 'auto' as unknown as number]}
            />
          )}
        </Tile>

        <Tile
          label={t('kpi.confidence.label')}
          level={levels.confidence}
          status={windowStatus}
          onRetry={onRetry}
          tip={
            <>
              <span>{t('kpi.confidence.def')}</span>
              {thresholdTip(format.decimal(THRESHOLDS.confidence.warning), format.decimal(THRESHOLDS.confidence.critical))}
            </>
          }
        >
          <Headline
            aside={
              insights.confidenceDelta === null ? (
                noComparison
              ) : (
                <DeltaChip
                  text={signed(insights.confidenceDelta, format.decimal)}
                  favourable={insights.confidenceDelta === 0 ? null : insights.confidenceDelta > 0}
                />
              )
            }
          >
            {insights.confidence === null ? (
              t('common.notMeasured')
            ) : (
              <Counter value={insights.confidence} format={format.decimal} />
            )}
          </Headline>
          <p className="type-label text-on-surface-variant">
            {insights.confidence === null
              ? t('kpi.sub.period', { period: periodLabel })
              : t('kpi.confidence.gap', {
                  gap: signed(insights.confidence - CONFIDENCE_TARGET, format.decimal),
                  target: format.decimal(CONFIDENCE_TARGET),
                })}
          </p>
          <BulletScale
            label={t('kpi.confidence.label')}
            value={insights.confidence}
            max={1}
            zones={[
              { to: THRESHOLDS.confidence.critical, level: 'critical' },
              { to: THRESHOLDS.confidence.warning, level: 'warning' },
              { to: 1, level: 'normal' },
            ]}
            target={CONFIDENCE_TARGET}
            format={format.decimal}
          />
          <Sparkline
            data={insights.confidenceDaily}
            color={palette.primary}
            label={t('kpi.spark.confidence')}
            format={format.decimal}
            reference={CONFIDENCE_TARGET}
            domain={[0.4, 1]}
          />
        </Tile>

        <Tile
          label={t('kpi.segments.label')}
          level={levels.coverage}
          status={segmentsStatus}
          onRetry={onRetry}
          tip={
            <>
              <span>{t('kpi.segments.def')}</span>
              {thresholdTip(format.percent(THRESHOLDS.coverage.warning), format.percent(THRESHOLDS.coverage.critical))}
            </>
          }
        >
          <Headline>
            {coverage ? (
              <>
                <Counter value={coverage.evaluated} format={(v) => format.number(Math.round(v))} />
                <span className="text-xl text-on-surface-variant">{` / ${format.number(coverage.total)}`}</span>
              </>
            ) : (
              t('common.notMeasured')
            )}
          </Headline>
          <div className="flex items-center gap-4">
            <RadialGauge share={coverageShare} color={palette.secondary} label={t('kpi.segments.label')} />
            <dl className="flex min-w-0 flex-col gap-1">
              <dt className="type-label text-on-surface-variant">{t('kpi.segments.remaining')}</dt>
              <dd className="text-lg font-semibold tabular-nums text-on-surface">
                {coverage ? format.number(coverage.total - coverage.evaluated) : '–'}
              </dd>
            </dl>
          </div>
        </Tile>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Panel
          icon="account_tree"
          title={t('kpi.flow.title')}
          subtitle={t('kpi.flow.sub', { n: format.number(flowTotal), period: periodLabel })}
        >
          <Body status={windowStatus} onRetry={onRetry}>
            <StackedBar
              label={t('kpi.flow.title')}
              segments={(['valide', 'rejete', 'a_valider'] as const).map((key) => ({
                key,
                value: insights.status[key],
                color: statusColor(palette, key),
              }))}
            />
            <ul className="flex flex-col gap-2">
              {(['valide', 'rejete', 'a_valider'] as const).map((key) => (
                <LegendRow
                  key={key}
                  color={statusColor(palette, key)}
                  label={t(`status.${key}` as MessageKey)}
                  value={format.number(insights.status[key])}
                  share={percentOf(insights.status[key], flowTotal)}
                />
              ))}
            </ul>
            <dl className="grid grid-cols-3 gap-2">
              <Fact
                label={t('kpi.flow.decisionRate')}
                value={insights.decisionRate === null ? '–' : format.percent(insights.decisionRate)}
              />
              <Fact
                label={t('kpi.flow.backlogMedian')}
                value={
                  insights.backlog.medianDays === null
                    ? '–'
                    : t('kpi.days', { n: format.number(insights.backlog.medianDays, 1) })
                }
              />
              <Fact
                label={t('kpi.flow.backlogOldest')}
                value={
                  insights.backlog.oldestDays === null
                    ? '–'
                    : t('kpi.days', { n: format.number(insights.backlog.oldestDays, 1) })
                }
              />
            </dl>
          </Body>
        </Panel>

        <Panel icon="verified" title={t('kpi.quality.title')} subtitle={t('kpi.quality.sub', { period: periodLabel })}>
          <Body status={windowStatus} onRetry={onRetry}>
            <StackedBar
              label={t('kpi.quality.title')}
              segments={(['validated', 'check', 'manual'] as const).map((band) => ({
                key: band,
                value: insights.bands[band],
                color: bandColor(palette, band),
              }))}
            />
            <ul className="flex flex-col gap-2">
              {(['validated', 'check', 'manual'] as const).map((band) => (
                <LegendRow
                  key={band}
                  color={bandColor(palette, band)}
                  label={`${t(`${bandLabelKey(band)}.short` as MessageKey)} · ${BAND_RANGE[band]}`}
                  value={format.number(insights.bands[band])}
                  share={percentOf(insights.bands[band], bandTotal)}
                />
              ))}
            </ul>
            <div className="flex items-center gap-3 rounded-xl bg-surface-container px-3 py-2.5">
              <Icon name="report" size={20} className="text-error" />
              <div className="flex min-w-0 flex-col">
                <span className="type-label font-normal text-on-surface-variant">{t('kpi.quality.mostRejected')}</span>
                {insights.mostRejected ? (
                  <span className="type-label text-on-surface">
                    <strong className="font-semibold">{t(`hazard.${insights.mostRejected.classe}` as MessageKey)}</strong>
                    {` · ${t('kpi.quality.mostRejectedValue', {
                      rate: format.percent(insights.mostRejected.rate),
                      n: format.number(insights.mostRejected.decided),
                    })}`}
                  </span>
                ) : (
                  <span className="type-label text-on-surface">{t('kpi.quality.none')}</span>
                )}
              </div>
            </div>
          </Body>
        </Panel>

        <Panel icon="route" title={t('kpi.coverage.title')} subtitle={t('kpi.coverage.sub')}>
          <Body status={segmentsStatus} onRetry={onRetry}>
            <ul className="flex flex-col gap-3">
              {usagerCoverage.map((row) => (
                <li key={row.usager} className="flex flex-col gap-1.5">
                  <div className="type-label flex items-center justify-between gap-2">
                    <span className="text-on-surface">{t(USAGER_LABEL[row.usager])}</span>
                    <span className="tabular-nums text-on-surface-variant">
                      <strong className="font-semibold text-on-surface">
                        {row.share === null ? '–' : format.percent(row.share)}
                      </strong>
                      {` · ${format.number(row.evaluated)} / ${format.number(row.total)}`}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={t(USAGER_LABEL[row.usager])}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={row.share === null ? undefined : Math.round(row.share * 100)}
                    className="relative h-2 overflow-hidden rounded-full bg-surface-container-high"
                  >
                    <span
                      className="block h-full rounded-full bg-secondary transition-[width] duration-700 motion-reduce:transition-none"
                      style={{ width: `${(row.share ?? 0) * 100}%` }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 w-px bg-on-surface/60"
                      style={{ insetInlineStart: `${THRESHOLDS.coverage.warning * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <p className="type-label text-on-surface-variant">
              {t('kpi.coverage.targetNote', { target: format.percent(THRESHOLDS.coverage.warning) })}
            </p>
          </Body>
        </Panel>
      </div>
    </section>
  );
}
