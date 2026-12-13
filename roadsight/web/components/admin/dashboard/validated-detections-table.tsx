'use client';

import { useMemo, useState } from 'react';
import { Icon } from '../ui/icon';
import { BandChip, HazardLabel, SeverityChip } from '../ui/chips';
import type { CardStatus } from '../ui/chart-card';
import { Pagination } from '../ui/pagination';
import { EmptyState, ErrorState, LoadingBlock } from '../ui/states';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useLocale } from '@/lib/i18n/locale-provider';
import { severityTotals } from '@/lib/metrics';
import { SEVERITIES, type Detection, type Severity } from '@/lib/types';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 10;
const SEVERITY_RANK: Record<Severity, number> = { faible: 0, moyenne: 1, elevee: 2 };

type SortKey = 'horodatage' | 'classe' | 'gravite' | 'route' | 'pk' | 'confiance';
type Sort = { key: SortKey; direction: 'ascending' | 'descending' };
type SeverityFilter = Severity | 'all';

const FILTER_OPTIONS: SeverityFilter[] = ['all', ...SEVERITIES];

const FILTER_TONE: Record<SeverityFilter, string> = {
  all: 'bg-primary text-on-primary',
  elevee: 'bg-error-container text-on-error-container',
  moyenne: 'bg-tertiary-container text-on-tertiary-container',
  faible: 'bg-surface-container-highest text-on-surface-variant',
};

const ROW_HOVER: Record<Severity, string> = {
  elevee: 'hover:bg-error-container/40',
  moyenne: 'hover:bg-tertiary-container/40',
  faible: 'hover:bg-surface-container-high',
};

function compareBy(key: SortKey, a: Detection, b: Detection): number {
  switch (key) {
    case 'horodatage':
      return Date.parse(a.horodatage) - Date.parse(b.horodatage);
    case 'classe':
      return a.classe.localeCompare(b.classe);
    case 'gravite':
      return SEVERITY_RANK[a.gravite] - SEVERITY_RANK[b.gravite];
    case 'route':
      return a.route.localeCompare(b.route);
    case 'pk':
      return a.pk - b.pk;
    case 'confiance':
      return a.confiance - b.confiance;
  }
}

function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  sort: Sort;
  onSort: (key: SortKey) => void;
}) {
  const active = sort.key === sortKey;
  const icon = !active ? 'unfold_more' : sort.direction === 'ascending' ? 'arrow_upward' : 'arrow_downward';
  return (
    <TableHead aria-sort={active ? sort.direction : 'none'}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          'inline-flex items-center gap-1 font-semibold transition-colors hover:text-primary',
          active && 'text-primary',
        )}
      >
        {label}
        <Icon name={icon} size={16} />
      </button>
    </TableHead>
  );
}

type Props = {
  detections: Detection[];
  status: CardStatus;
  onRetry: () => void;
  className?: string;
};

export function ValidatedDetectionsTable({ detections, status, onRetry, className }: Props) {
  const { t, format } = useLocale();
  const [severity, setSeverity] = useState<SeverityFilter>('all');
  const [sort, setSort] = useState<Sort>({ key: 'horodatage', direction: 'descending' });
  const [page, setPage] = useState(0);

  const totals = useMemo(() => severityTotals(detections), [detections]);
  const rows = useMemo(() => {
    const filtered = severity === 'all' ? detections : detections.filter((d) => d.gravite === severity);
    const direction = sort.direction === 'ascending' ? 1 : -1;
    return [...filtered].sort((a, b) => direction * compareBy(sort.key, a, b));
  }, [detections, severity, sort]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageRows = rows.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  function selectSeverity(next: SeverityFilter) {
    setSeverity(next);
    setPage(0);
  }

  function toggleSort(key: SortKey) {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === 'ascending' ? 'descending' : 'ascending' }
        : { key, direction: 'ascending' },
    );
    setPage(0);
  }

  return (
    <section
      aria-labelledby="validated-title"
      className={cn(
        'flex min-w-0 flex-col gap-5 rounded-[28px] border border-outline/50 bg-surface-container p-5 sm:p-6',
        className,
      )}
    >
      <header>
        <h2 id="validated-title" className="type-title text-balance">
          {t('map.table')}
        </h2>
      </header>

      {status === 'loading' && <LoadingBlock lines={6} />}
      {status === 'error' && <ErrorState onRetry={onRetry} />}
      {status === 'ready' && detections.length === 0 && <EmptyState icon="map" title={t('map.noHotspots')} />}
      {status === 'ready' && detections.length > 0 && (
        <>
          <div role="group" aria-label={t('table.severity')} className="flex flex-wrap gap-2">
            {FILTER_OPTIONS.map((option) => {
              const active = severity === option;
              const count = option === 'all' ? detections.length : totals[option];
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectSeverity(option)}
                  className={cn(
                    'type-label inline-flex min-h-9 items-center gap-2 rounded-full px-3.5 font-semibold transition-[opacity,box-shadow] duration-200',
                    FILTER_TONE[option],
                    active
                      ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface-container'
                      : 'opacity-70 hover:opacity-100',
                  )}
                >
                  {option === 'all' ? t('filter.all') : t(`severity.${option}`)}
                  <span className="tabular-nums">{format.number(count)}</span>
                </button>
              );
            })}
          </div>

          {rows.length === 0 ? (
            <EmptyState icon="filter_alt" title={t('filter.empty')} />
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <SortHeader label={t('table.class')} sortKey="classe" sort={sort} onSort={toggleSort} />
                      <SortHeader label={t('table.severity')} sortKey="gravite" sort={sort} onSort={toggleSort} />
                      <SortHeader label={t('table.route')} sortKey="route" sort={sort} onSort={toggleSort} />
                      <SortHeader label={t('table.pk')} sortKey="pk" sort={sort} onSort={toggleSort} />
                      <SortHeader label={t('table.confidence')} sortKey="confiance" sort={sort} onSort={toggleSort} />
                      <SortHeader label={t('table.date')} sortKey="horodatage" sort={sort} onSort={toggleSort} />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pageRows.map((detection) => (
                      <TableRow key={detection.id} className={cn('transition-colors', ROW_HOVER[detection.gravite])}>
                        <TableCell>
                          <HazardLabel classe={detection.classe} />
                        </TableCell>
                        <TableCell>
                          <SeverityChip severity={detection.gravite} />
                        </TableCell>
                        <TableCell className="font-semibold">{detection.route}</TableCell>
                        <TableCell className="tabular-nums">{format.number(detection.pk, 2)}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="tabular-nums font-semibold">{format.decimal(detection.confiance)}</span>
                            <BandChip confidence={detection.confiance} />
                          </div>
                        </TableCell>
                        <TableCell className="tabular-nums">{format.dateTime(detection.horodatage)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pagination
                page={currentPage}
                pageCount={pageCount}
                pageSize={PAGE_SIZE}
                total={rows.length}
                onPageChange={setPage}
              />
            </>
          )}
        </>
      )}
    </section>
  );
}
