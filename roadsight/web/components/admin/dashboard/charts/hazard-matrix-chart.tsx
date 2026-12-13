'use client';

import { ChartCard, type CardStatus } from '../../ui/chart-card';
import { ChartTable } from '../../ui/chart-table';
import { hazardMatrix } from '@/lib/metrics';
import { useLocale } from '@/lib/i18n/locale-provider';
import { ROUTES, type Detection } from '@/lib/types';
import { cn } from '@/lib/utils';

type Props = {
  detections: Detection[];
  status: CardStatus;
  onRetry: () => void;
  className?: string;
};

/** Cell colour encodes the share of the class within its row; the number is the count. */
function shadeFor(share: number | null): string {
  if (share === null || share < 0.2) return 'bg-surface-container-high text-on-surface';
  if (share < 0.5) return 'bg-primary-container text-on-primary-container';
  return 'bg-primary text-on-primary';
}

export function HazardMatrixChart({ detections, status, onRetry, className }: Props) {
  const { t, format } = useLocale();
  const rows = hazardMatrix(detections);

  return (
    <ChartCard
      className={className}
      title={t('chart.heat.title')}
      subtitle={t('chart.heat.sub')}
      summary={t('chart.heat.summary')}
      fileName="classes-par-route"
      status={status}
      onRetry={onRetry}
      table={
        <ChartTable
          caption={t('chart.heat.title')}
          headers={[t('chart.heat.column.class'), ...ROUTES, t('common.total')]}
          rows={rows.map((row) => [
            t(`hazard.${row.classe}`),
            ...ROUTES.map((route) => format.number(row.counts[route])),
            format.number(row.total),
          ])}
        />
      }
      footer={<p className="type-label text-on-surface-variant text-pretty">{t('chart.heat.legend')}</p>}
    >
      <table className="w-full border-separate border-spacing-1 text-sm">
        <caption className="sr-only">{t('chart.heat.title')}</caption>
        <thead>
          <tr>
            <th scope="col" className="text-start font-medium text-on-surface-variant">
              {t('chart.heat.column.class')}
            </th>
            {ROUTES.map((route) => (
              <th key={route} scope="col" className="font-semibold text-on-surface">
                {route}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.classe}>
              <th scope="row" className="py-2 text-start font-medium text-on-surface">
                {t(`hazard.${row.classe}`)}
              </th>
              {ROUTES.map((route) => (
                <td
                  key={route}
                  className={cn(
                    'h-12 rounded-md text-center font-semibold tabular-nums',
                    shadeFor(row.shares[route]),
                  )}
                >
                  {format.number(row.counts[route])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </ChartCard>
  );
}
