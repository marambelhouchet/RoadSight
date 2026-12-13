'use client';

import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { ChartCard, type CardStatus } from '../../ui/chart-card';
import { ChartLegend } from '../../ui/chart-legend';
import { ChartTable } from '../../ui/chart-table';
import { confidenceBand, confidenceHistogram, type ConfidenceBand } from '@/lib/metrics';
import { bandColor, useChartPalette } from '@/lib/design/palette';
import { useLocale } from '@/lib/i18n/locale-provider';
import { bandLabelKey } from '@/lib/i18n/labels';
import { usePrefersReducedMotion } from '@/lib/hooks/ui';
import type { Detection } from '@/lib/types';

const BANDS: ConfidenceBand[] = ['validated', 'check', 'manual'];
const VALIDATED_FLOOR = 0.8;
const CHECK_FLOOR = 0.6;

type Props = {
  detections: Detection[];
  status: CardStatus;
  onRetry: () => void;
  className?: string;
};

export function ConfidenceHistogramChart({ detections, status, onRetry, className }: Props) {
  const { t, format } = useLocale();
  const palette = useChartPalette();
  const reduceMotion = usePrefersReducedMotion();

  const bins = confidenceHistogram(detections);
  const data = bins.map((bin) => ({ label: format.decimal(bin.from), count: bin.count, band: bin.band }));
  const counts = { validated: 0, check: 0, manual: 0 };
  for (const detection of detections) counts[confidenceBand(detection.confiance)] += 1;

  return (
    <ChartCard
      className={className}
      title={t('chart.histo.title')}
      subtitle={t('chart.histo.sub', { n: format.number(detections.length) })}
      summary={t('chart.histo.summary', {
        validated: format.number(counts.validated),
        check: format.number(counts.check),
        manual: format.number(counts.manual),
      })}
      fileName="confiance-histogramme"
      status={status}
      onRetry={onRetry}
      table={
        <ChartTable
          caption={t('chart.histo.title')}
          headers={[t('chart.bin'), t('chart.band'), t('chart.count')]}
          rows={bins.map((bin) => [format.decimal(bin.from), t(bandLabelKey(bin.band)), format.number(bin.count)])}
        />
      }
      footer={
        <ChartLegend
          items={BANDS.map((band) => ({
            label: t(bandLabelKey(band)),
            color: bandColor(palette, band),
            value: format.number(counts[band]),
          }))}
        />
      }
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barCategoryGap={2} margin={{ top: 24, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={palette.grid} vertical={false} />
            <XAxis dataKey="label" interval={1} tick={{ fill: palette.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={{ fill: palette.axis, fontSize: 12 }} tickLine={false} axisLine={false} width={36} />
            <Tooltip formatter={(value) => format.number(Number(value))} />
            <ReferenceLine
              x={format.decimal(CHECK_FLOOR)}
              stroke={palette.axis}
              strokeDasharray="4 4"
              label={{ value: format.decimal(CHECK_FLOOR), position: 'top', fill: palette.axis, fontSize: 12 }}
            />
            <ReferenceLine
              x={format.decimal(VALIDATED_FLOOR)}
              stroke={palette.axis}
              strokeDasharray="4 4"
              label={{ value: format.decimal(VALIDATED_FLOOR), position: 'top', fill: palette.axis, fontSize: 12 }}
            />
            <Bar dataKey="count" name={t('chart.count')} isAnimationActive={!reduceMotion}>
              {data.map((entry) => (
                <Cell key={entry.label} fill={bandColor(palette, entry.band)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
