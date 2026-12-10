'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Keyboard, X, ImageOff } from 'lucide-react';
import { useT, useI18n } from '@/lib/i18n';
import { useAsync } from '@/lib/hooks';
import { data } from '@/lib/data';
import { formatDateTime } from '@/lib/format';
import { confidenceBand, type Detection } from '@/lib/domain';
import { Button, ErrorState, Modal, Notice, Skeleton, EmptyState, PageHeader, Card } from './ui';
import { ClassLabel, ConfidenceChip } from './Severity';

/** File de validation : confiance croissante, raccourcis clavier V / R / flèches / ?. */
export function ReviewQueue() {
  const t = useT();
  const { lang } = useI18n();
  const queue = useAsync(() => data.review(50), []);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [helpOpen, setHelpOpen] = useState(false);
  const [pendingReject, setPendingReject] = useState<number[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const rows: Detection[] = useMemo(() => queue.data ?? [], [queue.data]);
  const current = rows[index];

  const apply = async (ids: number[], statut: 'valide' | 'rejete') => {
    if (ids.length === 0) return;
    setBusy(true);
    try {
      for (const id of ids) await data.setStatus(id, statut);
      setNotice(t('bulkDone', { n: ids.length }));
      setPicked(new Set());
      queue.reload();
    } catch {
      setNotice(t('statusError'));
    } finally {
      setBusy(false);
    }
  };

  // Raccourcis : ignorés pendant la saisie dans un champ.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (helpOpen || pendingReject) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, rows.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
      else if (e.key === 'v' && current) apply([current.id], 'valide');
      else if (e.key === 'r' && current) setPendingReject([current.id]);
      else if (e.key === '?') setHelpOpen(true);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, current, helpOpen, pendingReject]);

  const togglePick = (id: number) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });

  const selectedIds = [...picked];

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={t('sectionSupervision')}
        title={t('reviewTitle')}
        subtitle={t('reviewSub')}
        actions={
          <Button variant="ghost" onClick={() => setHelpOpen(true)} aria-label={t('shortcuts')}>
            <Keyboard size={18} aria-hidden />{t('shortcuts')}
          </Button>
        }
      />

      <Card className="grid gap-2 text-sm">
        <p className="font-semibold">{t('ruleTitle')}</p>
        <ul className="grid gap-1 text-muted sm:grid-cols-3">
          <li>{t('ruleHigh')}</li>
          <li>{t('ruleMid')}</li>
          <li>{t('ruleLow')}</li>
        </ul>
      </Card>

      {notice && <Notice tone="success">{notice}</Notice>}
      {queue.error && <ErrorState message={queue.error} onRetry={queue.reload} />}

      {queue.loading && !queue.data ? (
        <Skeleton className="h-80" />
      ) : rows.length === 0 ? (
        <EmptyState title={t('noPending')} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-muted" aria-live="polite">
              {picked.size > 0 ? t('bulkSelected', { n: picked.size }) : ''}
            </span>
            <Button variant="primary" disabled={picked.size === 0 || busy} onClick={() => apply(selectedIds, 'valide')}>
              <Check size={18} aria-hidden />{t('bulkValidate')}
            </Button>
            <Button variant="danger" disabled={picked.size === 0 || busy} onClick={() => setPendingReject(selectedIds)}>
              <X size={18} aria-hidden />{t('bulkReject')}
            </Button>
          </div>

          <div className="overflow-x-auto rounded-card border border-edge bg-surface">
            <table className="w-full min-w-[760px] text-sm">
              <caption className="sr-only">{t('reviewTitle')}</caption>
              <thead>
                <tr className="border-b border-edge text-muted">
                  <th scope="col" className="w-12 px-3 py-3"><span className="sr-only">{t('bulkSelected', { n: 0 })}</span></th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">{t('colImage')}</th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">{t('colClasse')}</th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">{t('colConf')}</th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">{t('colRoute')}</th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">{t('colTime')}</th>
                  <th scope="col" className="px-3 py-3 text-end font-medium"><span className="sr-only">{t('validate')}</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d, i) => {
                  const active = i === index;
                  return (
                    <tr
                      key={d.id}
                      aria-current={active ? 'true' : undefined}
                      onClick={() => setIndex(i)}
                      className={`border-b border-edge last:border-0 ${active ? 'bg-bg' : ''}`}
                    >
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          className="h-5 w-5 accent-[var(--info)]"
                          checked={picked.has(d.id)}
                          onChange={() => togglePick(d.id)}
                          aria-label={`${t(`cls_${d.classe}` as const)} #${d.id}`}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <span className="grid h-10 w-14 place-items-center rounded-input border border-edge text-muted" aria-label={t('thumbMissing')}>
                          <ImageOff size={16} aria-hidden />
                        </span>
                      </td>
                      <td className="px-3 py-3"><ClassLabel classe={d.classe} /></td>
                      <td className="px-3 py-3"><ConfidenceChip value={d.confiance} /></td>
                      <td className="px-3 py-3">{d.route ?? '—'}</td>
                      <td className="px-3 py-3 tabular-nums">{formatDateTime(d.horodatage, lang)}</td>
                      <td className="px-3 py-3 text-end">
                        <div className="flex justify-end gap-2">
                          <Button size="md" variant="primary" disabled={busy} onClick={(e) => { e.stopPropagation(); apply([d.id], 'valide'); }}>
                            {t('validate')}
                          </Button>
                          <Button size="md" variant="secondary" disabled={busy} onClick={(e) => { e.stopPropagation(); setPendingReject([d.id]); }}>
                            {t('reject')}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {current && confidenceBand(current.confiance) === 'low' && (
            <Notice tone="warn">{t('ruleLow')}</Notice>
          )}
        </>
      )}

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title={t('shortcuts')}
        footer={<Button onClick={() => setHelpOpen(false)}>{t('close')}</Button>}
      >
        <p>{t('shortcutsHelp')}</p>
      </Modal>

      <Modal
        open={pendingReject !== null}
        onClose={() => setPendingReject(null)}
        title={t('rejectTitle')}
        footer={
          <>
            <Button onClick={() => setPendingReject(null)}>{t('cancel')}</Button>
            <Button
              variant="danger"
              onClick={() => { const ids = pendingReject ?? []; setPendingReject(null); apply(ids, 'rejete'); }}
            >
              {t('reject')}
            </Button>
          </>
        }
      >
        <p>{t('rejectBody')}</p>
      </Modal>
    </div>
  );
}
