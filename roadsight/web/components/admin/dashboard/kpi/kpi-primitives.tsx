'use client';

import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import { Icon } from '../../ui/icon';
import { Tooltip as UiTooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useChartPalette } from '@/lib/design/palette';
import { usePrefersReducedMotion } from '@/lib/hooks/ui';
import { useLocale } from '@/lib/i18n/locale-provider';
import type { MessageKey } from '@/lib/i18n/messages';
import type { DailyValue, KpiLevel } from '@/lib/kpi-insights';
import { cn } from '@/lib/utils';

export const LEVEL_KEY: Record<KpiLevel, MessageKey> = {
  normal: 'kpi.level.normal',
  warning: 'kpi.level.warning',
  critical: 'kpi.level.critical',
  unknown: 'kpi.level.unknown',
};

const LEVEL_CLASS: Record<KpiLevel, { pill: string; dot: string }> = {
  normal: { pill: 'bg-success-container text-on-success-container', dot: 'bg-success' },
  warning: { pill: 'bg-tertiary-container text-on-tertiary-container', dot: 'bg-tertiary' },
  critical: { pill: 'bg-error-container text-on-error-container', dot: 'bg-error' },
  unknown: { pill: 'bg-surface-container-high text-on-surface-variant', dot: 'bg-on-surface-variant' },
};

export function LevelPill({ level }: { level: KpiLevel }) {
  const { t } = useLocale();
  return (
    <span
      className={cn(
        'type-label inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold',
        LEVEL_CLASS[level].pill,
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', LEVEL_CLASS[level].dot)} />
      {t(LEVEL_KEY[level])}
    </span>
  );
}

export function LevelDot({ level }: { level: KpiLevel }) {
  return <span aria-hidden="true" className={cn('size-2 rounded-full', LEVEL_CLASS[level].dot)} />;
}

export function InfoTip({ label, children }: { label: string; children: React.ReactNode }) {
  const { t } = useLocale();
  return (
    <UiTooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={`${t('common.definition')} : ${label}`}
            className="flex size-7 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          />
        }
      >
        <Icon name="info" size={16} />
      </TooltipTrigger>
      <TooltipContent className="flex max-w-72 flex-col gap-1.5 text-pretty">{children}</TooltipContent>
    </UiTooltip>
  );
}

/** Positive is the favourable direction; null means the change carries no judgement. */
export function DeltaChip({ text, favourable }: { text: string; favourable: boolean | null }) {
  const tone =
    favourable === null
      ? 'bg-surface-container-high text-on-surface'
      : favourable
        ? 'bg-success-container text-on-success-container'
        : 'bg-error-container text-on-error-container';
  return (
    <span className={cn('type-label inline-flex items-center rounded-md px-1.5 py-0.5 font-bold tabular-nums', tone)}>
      {text}
    </span>
  );
}

type SparklineProps = {
  data: DailyValue[];
  color: string;
  label: string;
  format: (value: number) => string;
  reference?: number;
  domain?: [number, number];
};

export function Sparkline({ data, color, label, format, reference, domain }: SparklineProps) {
  const { t, format: fmt } = useLocale();
  const palette = useChartPalette();
  const reduceMotion = usePrefersReducedMotion();
  const hasData = data.some((point) => point.value !== null);

  if (!hasData) {
    return (
      <p className="type-label flex h-14 items-center text-on-surface-variant">{t('common.notMeasured')}</p>
    );
  }

  return (
    <figure className="flex flex-col gap-1">
      <figcaption className="sr-only">{label}</figcaption>
      <div className="h-14 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 2, bottom: 2, left: 2 }}>
            <YAxis hide domain={domain ?? ['auto', 'auto']} />
            {reference !== undefined && (
              <ReferenceLine y={reference} stroke={palette.axis} strokeDasharray="3 3" strokeOpacity={0.6} />
            )}
            <Tooltip
              cursor={{ stroke: palette.axis, strokeDasharray: '3 3' }}
              allowEscapeViewBox={{ x: false, y: true }}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as DailyValue | undefined;
                if (!active || !point) return null;
                return (
                  <div className="type-label flex flex-col rounded-lg border border-outline bg-surface-container-highest px-2.5 py-1.5 text-on-surface shadow-md">
                    <span className="text-on-surface-variant">{fmt.dayMonth(point.time)}</span>
                    <span className="font-bold tabular-nums">
                      {point.value === null ? t('kpi.spark.noData') : format(point.value)}
                    </span>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fill={color}
              fillOpacity={0.12}
              connectNulls={false}
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0, fill: color }}
              isAnimationActive={!reduceMotion}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <span className="type-label text-on-surface-variant">{label}</span>
    </figure>
  );
}

export type BulletZone = { to: number; level: Exclude<KpiLevel, 'unknown'> };

const ZONE_CLASS: Record<BulletZone['level'], string> = {
  normal: 'bg-success/30',
  warning: 'bg-tertiary/35',
  critical: 'bg-error/35',
};

/** Linear scale with status zones, a value marker, and an optional target tick. */
export function BulletScale({
  value,
  max,
  zones,
  target,
  label,
  format,
}: {
  value: number | null;
  max: number;
  zones: BulletZone[];
  target?: number;
  label: string;
  format: (value: number) => string;
}) {
  const position = (v: number) => `${Math.min(100, Math.max(0, (v / max) * 100))}%`;
  let from = 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value ?? undefined}
        aria-valuetext={value === null ? undefined : format(value)}
        className="relative h-2 overflow-hidden rounded-full"
      >
        <div className="flex h-full">
          {zones.map((zone) => {
            const width = ((Math.min(zone.to, max) - from) / max) * 100;
            from = Math.min(zone.to, max);
            return <span key={zone.to} className={ZONE_CLASS[zone.level]} style={{ width: `${width}%` }} />;
          })}
        </div>
        {target !== undefined && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 w-px bg-on-surface/60"
            style={{ insetInlineStart: position(target) }}
          />
        )}
      </div>
      <div className="relative h-0">
        {value !== null && (
          <span
            aria-hidden="true"
            className="absolute -top-3.5 size-3 -translate-x-1/2 rounded-full border-2 border-surface-container-low bg-on-surface rtl:translate-x-1/2"
            style={{ insetInlineStart: position(value) }}
          />
        )}
      </div>
      <div className="type-label flex justify-between text-on-surface-variant tabular-nums">
        <span>{format(0)}</span>
        {target !== undefined && <span>{`▲ ${format(target)}`}</span>}
        <span>{format(max)}</span>
      </div>
    </div>
  );
}

export function RadialGauge({
  share,
  size = 88,
  color,
  label,
}: {
  share: number | null;
  size?: number;
  color: string;
  label: string;
}) {
  const { format } = useLocale();
  const palette = useChartPalette();
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, share ?? 0));

  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={share === null ? undefined : Math.round(clamped * 100)}
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={palette.grid} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          className="transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none"
        />
      </svg>
      <span className="absolute text-sm font-bold tabular-nums text-on-surface">
        {share === null ? '–' : format.percent(clamped)}
      </span>
    </div>
  );
}

export function StackedBar({
  segments,
  label,
}: {
  segments: { key: string; value: number; color: string }[];
  label: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  return (
    <div role="img" aria-label={label} className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-surface-container-high">
      {total > 0 &&
        segments.map((segment) =>
          segment.value > 0 ? (
            <span
              key={segment.key}
              className="h-full transition-[width] duration-700 motion-reduce:transition-none"
              style={{ width: `${(segment.value / total) * 100}%`, backgroundColor: segment.color }}
            />
          ) : null,
        )}
    </div>
  );
}
