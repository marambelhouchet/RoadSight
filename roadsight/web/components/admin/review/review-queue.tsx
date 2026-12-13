'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../ui/icon';
import { BandChip, HazardLabel, SeverityChip } from '../ui/chips';
import { PageHeader } from '../ui/page-header';
import { Pagination } from '../ui/pagination';
import { EmptyState, ErrorState, LoadingBlock } from '../ui/states';
import { RejectButton, ValidateButton } from './decision-buttons';
import { ReviewDetailDialog } from './review-detail-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dataService } from '@/lib/data/service';
import { useRevalidateAdmin, useReview } from '@/lib/data/hooks';
import { useIsPhone } from '@/lib/hooks/ui';
import { useLocale } from '@/lib/i18n/locale-provider';
import { formatPk } from '@/lib/pk';
import { SEVERITIES, type ReviewItem, type Severity } from '@/lib/types';

type Decision = 'valide' | 'rejete';
type SeverityFilter = Severity | 'all';
type SortDirection = 'asc' | 'desc';

const PAGE_SIZE = 10;
const SEVERITY_FILTERS: readonly SeverityFilter[] = ['all', ...SEVERITIES];

export function ReviewQueue() {
  const { t, format } = useLocale();
  const searchParams = useSearchParams();
  const filter = (searchParams.get('q') ?? '').trim();
  const review = useReview();
  const revalidate = useRevalidateAdmin();
  const isPhone = useIsPhone();

  const [selected, setSelected] = useState<string[]>([]);
  const [rejectTargets, setRejectTargets] = useState<ReviewItem[] | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [actionFailed, setActionFailed] = useState(false);
  const [page, setPage] = useState(0);
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [session, setSession] = useState({ validated: 0, rejected: 0 });
  const [cursor, setCursor] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);

  const all = review.data ?? [];

  const items = useMemo(() => {
    const query = filter.toLowerCase();
    const matches = all.filter(
      (item) =>
        (severityFilter === 'all' || item.gravite === severityFilter) &&
        (!query ||
          item.id.toLowerCase().includes(query) ||
          item.route.toLowerCase().includes(query) ||
          item.classe.includes(query.replace(/-/g, '_')) ||
          t(`hazard.${item.classe}`).toLowerCase().includes(query)),
    );
    const sign = sortDirection === 'asc' ? 1 : -1;
    return [...matches].sort((a, b) => sign * (a.confiance - b.confiance));
  }, [all, filter, severityFilter, sortDirection, t]);

  const severityCounts = useMemo(() => {
    const counts: Record<SeverityFilter, number> = { all: all.length, elevee: 0, moyenne: 0, faible: 0 };
    for (const item of all) counts[item.gravite] += 1;
    return counts;
  }, [all]);

  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageStart = currentPage * PAGE_SIZE;
  const pageItems = items.slice(pageStart, pageStart + PAGE_SIZE);
  const selectedItems = items.filter((item) => selected.includes(item.id));
  const allSelected = items.length > 0 && selectedItems.length === items.length;

  // Ligne active au clavier : repart en haut à chaque changement de liste ou de page.
  useEffect(() => {
    setCursor(0);
  }, [currentPage, filter, severityFilter, sortDirection]);

  // Raccourcis (cahier des charges, accessibilité) : V valider · R rejeter · ↑ ↓ naviguer · ? aide.
  // Ignorés pendant la saisie et quand une boîte de dialogue est ouverte.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (detailId || rejectTargets || helpOpen || busy) return;
      const current = pageItems[Math.min(cursor, pageItems.length - 1)];
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setCursor((c) => Math.min(c + 1, pageItems.length - 1));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setCursor((c) => Math.max(c - 1, 0));
      } else if ((event.key === 'v' || event.key === 'V') && current) {
        void apply([current], 'valide');
      } else if ((event.key === 'r' || event.key === 'R') && current) {
        setRejectTargets([current]);
      } else if (event.key === '?') {
        setHelpOpen(true);
      }
    }
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
    // apply est une fonction interne stable pour ce rendu : la liste de dépendances suit les états lus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor, pageItems, detailId, rejectTargets, helpOpen, busy]);

  const detailIndex = detailId ? items.findIndex((item) => item.id === detailId) : -1;
  const detailItem = detailIndex >= 0 ? items[detailIndex] : undefined;

  const sessionDone = session.validated + session.rejected;
  const sessionTotal = sessionDone + all.length;
  const sessionPercent = sessionTotal > 0 ? Math.round((sessionDone / sessionTotal) * 100) : 0;

  async function apply(targets: ReviewItem[], statut: Decision) {
    setBusy(true);
    setActionFailed(false);
    try {
      await Promise.all(targets.map((item) => dataService.setDetectionStatus(item.id, statut)));
      const targetIds = new Set(targets.map((item) => item.id));
      setSelected((prev) => prev.filter((id) => !targetIds.has(id)));
      setSession((prev) => ({
        validated: prev.validated + (statut === 'valide' ? targets.length : 0),
        rejected: prev.rejected + (statut === 'rejete' ? targets.length : 0),
      }));
      setAnnouncement(
        targets.length === 1
          ? t(statut === 'valide' ? 'review.done.validated' : 'review.done.rejected', { id: targets[0].id })
          : t('review.done.bulk', { n: targets.length }),
      );
      await revalidate();
    } catch {
      setActionFailed(true);
    } finally {
      setBusy(false);
    }
  }

  function decideFromDetail(statut: Decision) {
    if (!detailItem) return;
    setDetailId(items[detailIndex + 1]?.id ?? null);
    void apply([detailItem], statut);
  }

  function rejectFromDetail() {
    if (!detailItem) return;
    setDetailId(null);
    setRejectTargets([detailItem]);
  }

  function confirmReject() {
    const targets = rejectTargets ?? [];
    setRejectTargets(null);
    void apply(targets, 'rejete');
  }

  function changeSeverity(value: SeverityFilter) {
    setSeverityFilter(value);
    setPage(0);
  }

  function toggleSort() {
    setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'));
    setPage(0);
  }

  const rejectList = rejectTargets ?? [];
  const singleReject = rejectList.length === 1 ? rejectList[0] : null;
  const sortIcon = sortDirection === 'asc' ? 'arrow_upward' : 'arrow_downward';

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader title={t('review.title')} />

      <section
        aria-labelledby="review-session-title"
        className="flex flex-col gap-4 rounded-xl bg-surface-container p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="review-session-title" className="type-title">
            {t('review.session')}
          </h2>
          <p className="type-label tabular-nums text-on-surface-variant">
            {t('review.progress', { done: format.number(sessionDone), total: format.number(sessionTotal) })}
          </p>
        </div>
        <div
          role="progressbar"
          aria-label={t('review.session')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={sessionPercent}
          className="h-2 overflow-hidden rounded-full bg-surface-container-highest"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-200 motion-reduce:transition-none"
            style={{ width: `${sessionPercent}%` }}
          />
        </div>
        <dl className="grid grid-cols-3 gap-3">
          <SessionStat label={t('review.sessionValidated')} value={format.number(session.validated)} tone="validate" />
          <SessionStat label={t('review.sessionRejected')} value={format.number(session.rejected)} tone="reject" />
          <SessionStat label={t('review.sessionPending')} value={format.number(all.length)} />
        </dl>
      </section>

      <div className="flex flex-col gap-3">
        <div role="group" aria-label={t('table.severity')} className="flex flex-wrap items-center gap-2">
          {SEVERITY_FILTERS.map((value) => {
            const active = severityFilter === value;
            return (
              <Button
                key={value}
                size="sm"
                variant={active ? 'default' : 'outline'}
                aria-pressed={active}
                onClick={() => changeSeverity(value)}
              >
                {value === 'all' ? t('review.allSeverities') : t(`severity.${value}`)}
                <span className="tabular-nums opacity-80">{format.number(severityCounts[value])}</span>
              </Button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="type-label tabular-nums text-on-surface-variant">
            {t('review.count', { shown: format.number(items.length), total: format.number(all.length) })}
          </span>
          <span className="type-label inline-flex items-center gap-1.5 rounded-md bg-surface-container-high px-2.5 py-1">
            <Icon name="visibility_off" size={16} />
            {t('review.blurred')}
          </span>
          {filter && (
            <Link
              href="/admin/review"
              className="type-label inline-flex items-center gap-1.5 rounded-md bg-primary-container px-2.5 py-1 text-on-primary-container"
            >
              {t('review.filter', { q: filter })}
              <Icon name="close" size={16} />
              <span className="sr-only">{t('review.clearFilter')}</span>
            </Link>
          )}
        </div>
      </div>

      {selectedItems.length > 0 && (
        <div role="toolbar" aria-label={t('table.actions')} className="flex flex-wrap items-center gap-2">
          <ValidateButton size="sm" disabled={busy || isPhone} onClick={() => void apply(selectedItems, 'valide')}>
            <Icon name="check" size={20} />
            {t('review.validateSelected', { n: format.number(selectedItems.length) })}
          </ValidateButton>
          <RejectButton size="sm" disabled={busy || isPhone} onClick={() => setRejectTargets(selectedItems)}>
            <Icon name="close" size={20} />
            {t('review.rejectSelected', { n: format.number(selectedItems.length) })}
          </RejectButton>
        </div>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {actionFailed && (
        <p role="alert" className="type-label text-error">
          {t('review.actionFailed')}
        </p>
      )}

      {review.error && <ErrorState onRetry={() => void review.mutate()} />}
      {!review.error && !review.data && <LoadingBlock lines={6} />}
      {review.data && items.length === 0 && (
        <EmptyState icon="task_alt" title={filter ? t('review.noMatch', { q: filter }) : t('review.empty')}>
          <Link href="/admin" className="type-label font-semibold text-primary underline underline-offset-4">
            {t('review.emptyLink')}
          </Link>
        </EmptyState>
      )}

      {review.data && items.length > 0 && (
        <div className="overflow-x-auto rounded-xl bg-surface-container">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    aria-label={t('review.selectAll')}
                    checked={allSelected}
                    onCheckedChange={(checked) => setSelected(checked ? items.map((item) => item.id) : [])}
                  />
                </TableHead>
                <TableHead>{t('table.image')}</TableHead>
                <TableHead>{t('table.class')}</TableHead>
                <TableHead>{t('table.severity')}</TableHead>
                <TableHead aria-sort={sortDirection === 'asc' ? 'ascending' : 'descending'}>
                  <button
                    type="button"
                    onClick={toggleSort}
                    aria-label={t('review.sortConfidence')}
                    className="inline-flex items-center gap-1 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 rounded-md"
                  >
                    {t('table.confidence')}
                    <Icon name={sortIcon} size={16} />
                  </button>
                </TableHead>
                <TableHead>
                  {t('table.route')} · {t('table.pk')}
                </TableHead>
                <TableHead>{t('table.date')}</TableHead>
                <TableHead>
                  <span className="sr-only">{t('table.actions')}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageItems.map((item, index) => {
                const isSelected = selected.includes(item.id);
                return (
                  <TableRow
                    key={item.id}
                    data-state={isSelected ? 'selected' : undefined}
                    data-cursor={index === cursor ? 'true' : undefined}
                    className={index === cursor ? 'bg-primary-container/40' : undefined}
                  >
                    <TableCell>
                      <Checkbox
                        aria-label={t('review.selectOne', { id: item.id })}
                        checked={isSelected}
                        onCheckedChange={(checked) =>
                          setSelected((prev) => (checked ? [...prev, item.id] : prev.filter((id) => id !== item.id)))
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => setDetailId(item.id)}
                        aria-label={t('review.openDetail', { id: item.id })}
                        className="group relative block rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <img
                          src={item.image_url}
                          alt=""
                          width={56}
                          height={56}
                          className="size-14 rounded-md bg-surface-container-high object-cover transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-md bg-primary/60 text-on-primary opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                        >
                          <Icon name="zoom_in" size={20} />
                        </span>
                      </button>
                    </TableCell>
                    <TableCell>
                      <HazardLabel classe={item.classe} />
                    </TableCell>
                    <TableCell>
                      <SeverityChip severity={item.gravite} />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <span className="font-semibold tabular-nums">{format.decimal(item.confiance)}</span>
                        <BandChip confidence={item.confiance} />
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {item.route} · {formatPk(item.pk)}
                    </TableCell>
                    <TableCell className="tabular-nums">{format.dateTime(item.horodatage)}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <ValidateButton size="sm" disabled={busy || isPhone} onClick={() => void apply([item], 'valide')}>
                          <Icon name="check" size={20} />
                          {t('review.validate')}
                        </ValidateButton>
                        <RejectButton size="sm" disabled={busy || isPhone} onClick={() => setRejectTargets([item])}>
                          <Icon name="close" size={20} />
                          {t('review.reject')}
                        </RejectButton>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <Pagination
            page={currentPage}
            pageCount={pageCount}
            pageSize={PAGE_SIZE}
            total={items.length}
            onPageChange={setPage}
          />
        </div>
      )}

      <ReviewDetailDialog
        item={detailItem}
        position={detailIndex + 1}
        total={items.length}
        disabled={busy || isPhone}
        onClose={() => setDetailId(null)}
        onPrevious={() => setDetailId(items[detailIndex - 1]?.id ?? null)}
        onNext={() => setDetailId(items[detailIndex + 1]?.id ?? null)}
        onValidate={() => decideFromDetail('valide')}
        onReject={rejectFromDetail}
      />

      <Dialog open={rejectTargets !== null} onOpenChange={(open) => !open && setRejectTargets(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {singleReject
                ? t('review.rejectTitle')
                : t('review.rejectBulkTitle', { n: format.number(rejectList.length) })}
            </DialogTitle>
            <DialogDescription>
              {singleReject
                ? t('review.rejectBody', {
                    id: singleReject.id,
                    classe: t(`hazard.${singleReject.classe}`),
                    route: singleReject.route,
                    pk: formatPk(singleReject.pk),
                  })
                : t('review.rejectBulkBody')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{t('common.cancel')}</DialogClose>
            <RejectButton disabled={busy} onClick={confirmReject}>
              {t('review.rejectConfirm')}
            </RejectButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('review.help.title')}</DialogTitle>
            <DialogDescription render={<ul className="flex flex-col gap-2" />}>
              <li>{t('review.help.validate')}</li>
              <li>{t('review.help.reject')}</li>
              <li>{t('review.help.nav')}</li>
              <li>{t('review.help.toggle')}</li>
              <li>{t('review.help.escape')}</li>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{t('common.close')}</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SessionStat({ label, value, tone }: { label: string; value: string; tone?: 'validate' | 'reject' }) {
  const toneClass = tone === 'validate' ? 'bg-validate/20' : tone === 'reject' ? 'bg-reject/15' : 'bg-surface';
  return (
    <div className={`flex flex-col gap-1 rounded-lg p-3 ${toneClass}`}>
      <dt className="type-label text-on-surface-variant">{label}</dt>
      <dd className="text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
