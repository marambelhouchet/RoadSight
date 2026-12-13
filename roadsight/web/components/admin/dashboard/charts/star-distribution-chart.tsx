'use client';

import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Icon } from '../../ui/icon';
import { ChartCard, type CardStatus } from '../../ui/chart-card';
import { ChartTable } from '../../ui/chart-table';
import { starDistribution } from '@/lib/metrics';
import { STAR_COLORS, useChartPalette, type StarLevel } from '@/lib/design/palette';
import { useLocale } from '@/lib/i18n/locale-provider';
import { USAGER_LABEL } from '@/lib/i18n/labels';
import { usePrefersReducedMotion } from '@/lib/hooks/ui';
import type { Segment, Usager } from '@/lib/types';
import { cn } from '@/lib/utils';

const LEVELS: StarLevel[] = [1, 2, 3, 4, 5];

type Props = {
  segments: Record<Usager, Segment[] | undefined>;
  selectedUsager: Usager;
  onSelectUsager: (usager: Usager) => void;
  status: CardStatus;
  onRetry: () => void;
  className?: string;
};

export function StarDistributionChart({
  segments,
  selectedUsager,
  onSelectUsager,
  status,
  onRetry,
  className,
}: Props) {
  const { t, format } = useLocale();
  const palette = useChartPalette();
  const reduceMotion = usePrefersReducedMotion();
  const [hidden, setHidden] = useState<StarLevel[]>([]);
  const rows = starDistribution(segments);

  const data = rows.map((row) => {
    const bar: Record<string, string | number> = { label: t(USAGER_LABEL[row.usager]) };
    LEVELS.forEach((level) => {
      bar[`s${level}`] = row.shares[level - 1] * 100;
    });
    return bar;
  });

  function toggleLevel(level: StarLevel) {
    setHidden((current) => {
      if (current.includes(level)) return current.filter((item) => item !== level);
      if (current.length === LEVELS.length - 1) return current;
      return [...current, level];
    });
  }

  return (
    <ChartCard
      className={className}
      title={t('chart.stars.title')}
      subtitle={t('chart.stars.sub')}
      summary={t('chart.stars.summary')}
      fileName="etoiles-par-usager"
      status={status}
      onRetry={onRetry}
      table={
        <ChartTable
          caption={t('chart.stars.title')}
          headers={[t('filter.usager'), t('chart.count'), '1', '2', '3', '4', '5']}
          rows={rows.map((row) => [
            t(USAGER_LABEL[row.usager]),
            format.number(row.evaluated),
            ...row.shares.map((share) => format.percent(share)),
          ])}
        />
      }
      footer={<p className="type-label text-on-surface-variant">{t('chart.stars.caption')}</p>}
    >
      <div className="flex flex-col gap-5">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
              <CartesianGrid stroke={palette.grid} horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 100]}
                tickFormatter={(value: number) => format.percent(value / 100)}
                tick={{ fill: palette.axis, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={130}
                tick={{ fill: palette.axis, fontSize: 13 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip formatter={(value) => format.percent(Number(value) / 100)} />
              {LEVELS.map((level) => (
                <Bar
                  key={level}
                  dataKey={`s${level}`}
                  name={String(level)}
                  stackId="stars"
                  fill={STAR_COLORS[level]}
                  hide={hidden.includes(level)}
                  isAnimationActive={!reduceMotion}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div role="group" aria-label={t('stars.levels')} className="flex flex-wrap gap-2">
          {LEVELS.map((level) => {
            const visible = !hidden.includes(level);
            return (
              <button
                key={level}
                type="button"
                aria-pressed={visible}
                onClick={() => toggleLevel(level)}
                className={cn(
                  'type-label inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 font-semibold tabular-nums transition-all duration-200',
                  visible ? 'border-transparent text-on-surface shadow-sm' : 'border-outline text-on-surface-variant opacity-60',
                )}
                style={visible ? { backgroundColor: `color-mix(in oklab, ${STAR_COLORS[level]} 18%, transparent)` } : undefined}
              >
                <span className="flex" style={{ color: STAR_COLORS[level] }}>
                  <Icon name="star" size={16} filled />
                </span>
                {format.number(level)}
              </button>
            );
          })}
        </div>

        <div role="group" aria-label={t('filter.usager')} className="flex flex-wrap gap-2">
          {rows.map((row) => {
            const selected = row.usager === selectedUsager;
            return (
              <button
                key={row.usager}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectUsager(row.usager)}
                className={cn(
                  'type-label inline-flex min-h-9 items-center gap-2 rounded-full px-3.5 font-semibold transition-colors duration-200',
                  selected
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest',
                )}
              >
                {t(USAGER_LABEL[row.usager])}
                <span className="tabular-nums opacity-80">{format.number(row.evaluated)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </ChartCard>
  );
}
