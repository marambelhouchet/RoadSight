'use client';

import { Area, AreaChart, Brush, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartCard, type CardStatus } from '../../ui/chart-card';
import { ChartLegend } from '../../ui/chart-legend';
import { ChartTable } from '../../ui/chart-table';
import { severitySeries, type Granularity, type TimeRange } from '@/lib/analysis';
import { severityColor, useChartPalette } from '@/lib/design/palette';
import { useLocale } from '@/lib/i18n/locale-provider';
import { usePrefersReducedMotion } from '@/lib/hooks/ui';
import { SEVERITIES, type Detection } from '@/lib/types';

type Props = {
  detections: Detection[];
  range: TimeRange;
  granularity: Granularity;
  status: CardStatus;
  onRetry: () => void;
  className?: string;
};

export function DailySeverityChart({ detections, range, granularity, status, onRetry, className }: Props) {
  const { t, format } = useLocale();
  const palette = useChartPalette();
  const reduceMotion = usePrefersReducedMotion();
  const series = severitySeries(detections, range, granularity);
  const total = series.reduce((sum, point) => sum + point.total, 0);
  const labelOf = (start: number) => (granularity === 'month' ? format.monthYear(start) : format.dayMonth(start));
  const data = series.map((point) => ({
    label: labelOf(point.start),
    elevee: point.elevee,
    moyenne: point.moyenne,
    faible: point.faible,
    total: point.total,
  }));

  return (
    <ChartCard
      className={className}
      title={t('chart.daily.title')}
      subtitle={t('chart.daily.sub', { n: format.number(detections.length) })}
      summary={t('chart.daily.summary', { total: format.number(total) })}
      fileName="dangers-par-jour"
      status={status}
      onRetry={onRetry}
      table={
        <ChartTable
          caption={t('chart.daily.title')}
          headers={[t('filter.granularity'), ...SEVERITIES.map((s) => t(`severity.${s}`)), t('common.total')]}
          rows={series.map((point) => [
            labelOf(point.start),
            ...SEVERITIES.map((s) => format.number(point[s])),
            format.number(point.total),
          ])}
        />
      }
    >
      <div className="flex flex-col gap-4">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={palette.grid} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: palette.axis, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: palette.axis, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={36}
              />
              <Tooltip formatter={(value, name) => [format.number(Number(value)), name]} />
              {SEVERITIES.map((s) => (
                <Area
                  key={s}
                  type="monotone"
                  dataKey={s}
                  name={t(`severity.${s}`)}
                  stackId="gravite"
                  stroke={severityColor(palette, s)}
                  fill={severityColor(palette, s)}
                  fillOpacity={0.35}
                  isAnimationActive={!reduceMotion}
                />
              ))}
              {data.length > 1 && (
                <Brush
                  dataKey="label"
                  height={24}
                  travellerWidth={10}
                  stroke={palette.grid}
                  fill={palette.surface}
                  aria-label={t('chart.brush')}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <ChartLegend items={SEVERITIES.map((s) => ({ label: t(`severity.${s}`), color: severityColor(palette, s) }))} />
      </div>
    </ChartCard>
  );
}
