'use client';

import { useState } from 'react';
import { HazardLabel, StarBadge } from '../ui/chips';
import type { CardStatus } from '../ui/chart-card';
import { Pagination } from '../ui/pagination';
import { EmptyState, ErrorState, LoadingBlock } from '../ui/states';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { COUNTERMEASURES, HAZARD_COUNTERMEASURE, PRICED_CATALOGUE, formatCost } from '@/lib/countermeasures';
import { priorityRows } from '@/lib/metrics';
import { useLocale } from '@/lib/i18n/locale-provider';
import { USAGER_LABEL } from '@/lib/i18n/labels';
import type { Detection, Segment, Usager } from '@/lib/types';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 10;
const MAX_ROWS = 500;

type Props = {
  segments: Segment[] | undefined;
  detections: Detection[];
  usager: Usager;
  status: CardStatus;
  onRetry: () => void;
  className?: string;
};

export function PriorityTable({ segments, detections, usager, status, onRetry, className }: Props) {
  const { t, format } = useLocale();
  const [page, setPage] = useState(0);
  const rows = segments && status === 'ready' ? priorityRows(segments, detections, MAX_ROWS) : [];
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageRows = rows.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE);

  return (
    <section
      aria-labelledby="priority-title"
      className={cn('flex min-w-0 flex-col gap-4 rounded-[28px] border border-outline/50 bg-surface-container p-5 sm:p-6', className)}
    >
      <header className="flex flex-col gap-1">
        <h2 id="priority-title" className="type-title text-balance">
          {t('prio.title')}
        </h2>
        <p className="type-label text-on-surface-variant text-pretty">
          {t('prio.sub', { usager: t(USAGER_LABEL[usager]) })}
        </p>
      </header>

      {status === 'loading' && <LoadingBlock lines={6} />}
      {status === 'error' && <ErrorState onRetry={onRetry} />}
      {status === 'ready' && rows.length === 0 && <EmptyState icon="rule" title={t('prio.empty')} />}
      {status === 'ready' && rows.length > 0 && (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('table.route')}</TableHead>
                <TableHead>{t('table.pk')}</TableHead>
                <TableHead>{t('table.stars')}</TableHead>
                <TableHead>{t('table.hazard')}</TableHead>
                <TableHead>{t('table.countermeasure')}</TableHead>
                <TableHead>{t('table.cost')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageRows.map(({ segment, dominant, hazardCount }) => {
                const countermeasure = COUNTERMEASURES[HAZARD_COUNTERMEASURE[dominant]];
                const cost = formatCost(countermeasure, t, format.number);
                return (
                  <TableRow key={segment.id}>
                    <TableCell className="font-semibold">{segment.route}</TableCell>
                    <TableCell className="tabular-nums">
                      {t('prio.pkRange', {
                        from: format.number(segment.pk_debut, 1),
                        to: format.number(segment.pk_fin, 1),
                      })}
                    </TableCell>
                    <TableCell>{segment.etoiles !== null && <StarBadge value={segment.etoiles} />}</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <HazardLabel classe={dominant} />
                        <span className="type-label text-on-surface-variant">
                          {t('prio.hazards', { n: format.number(hazardCount) })}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{t(countermeasure.labelKey)}</TableCell>
                    <TableCell className="tabular-nums">{cost ?? t('prio.notPriced')}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <Pagination
            page={currentPage}
            pageCount={pageCount}
            pageSize={PAGE_SIZE}
            total={rows.length}
            onPageChange={setPage}
          />
        </div>
      )}

      {status === 'ready' && (
        <footer className="flex flex-col gap-3">
          <details className="rounded-2xl bg-surface-container-high p-4">
            <summary className="type-label cursor-pointer font-medium">{t('prio.catalogue')}</summary>
            <ul className="mt-3 flex flex-col gap-2">
              {PRICED_CATALOGUE.map((id) => {
                const countermeasure = COUNTERMEASURES[id];
                return (
                  <li key={id} className="type-label flex flex-wrap justify-between gap-2">
                    <span>{t(countermeasure.labelKey)}</span>
                    <span className="tabular-nums">{formatCost(countermeasure, t, format.number)}</span>
                  </li>
                );
              })}
            </ul>
          </details>
        </footer>
      )}
    </section>
  );
}
