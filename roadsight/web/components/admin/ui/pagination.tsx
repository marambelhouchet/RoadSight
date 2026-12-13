'use client';

import { Button } from '@/components/ui/button';
import { useLocale } from '@/lib/i18n/locale-provider';
import { Icon } from './icon';

type Props = {
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
};

type PageSlot = number | 'gap';

function visiblePages(page: number, pageCount: number): PageSlot[] {
  const candidates = Array.from(new Set([0, pageCount - 1, page - 1, page, page + 1]))
    .filter((p) => p >= 0 && p < pageCount)
    .sort((a, b) => a - b);
  return candidates.flatMap((p, index): PageSlot[] =>
    index > 0 && p - candidates[index - 1] > 1 ? ['gap', p] : [p],
  );
}

export function Pagination({ page, pageCount, pageSize, total, onPageChange }: Props) {
  const { t, format } = useLocale();
  if (total <= pageSize) return null;

  const first = page * pageSize + 1;
  const last = Math.min(total, (page + 1) * pageSize);

  return (
    <nav aria-label={t('pager.label')} className="flex flex-wrap items-center justify-between gap-3 pt-2">
      <p className="type-label text-on-surface-variant tabular-nums">
        {t('pager.range', {
          from: format.number(first),
          to: format.number(last),
          total: format.number(total),
        })}
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          disabled={page === 0}
          onClick={() => onPageChange(page - 1)}
          aria-label={t('pager.prev')}
          className="rounded-full"
        >
          <Icon name="chevron_left" size={20} className="rtl:rotate-180" />
        </Button>
        {visiblePages(page, pageCount).map((slot, index) =>
          slot === 'gap' ? (
            <span key={`gap-${index}`} aria-hidden="true" className="px-1 text-on-surface-variant">
              …
            </span>
          ) : (
            <Button
              key={slot}
              variant={slot === page ? 'default' : 'ghost'}
              size="icon"
              aria-current={slot === page ? 'page' : undefined}
              aria-label={t('pager.page', { page: format.number(slot + 1), total: format.number(pageCount) })}
              onClick={() => onPageChange(slot)}
              className="rounded-full tabular-nums"
            >
              {format.number(slot + 1)}
            </Button>
          ),
        )}
        <Button
          variant="ghost"
          size="icon"
          disabled={page >= pageCount - 1}
          onClick={() => onPageChange(page + 1)}
          aria-label={t('pager.next')}
          className="rounded-full"
        >
          <Icon name="chevron_right" size={20} className="rtl:rotate-180" />
        </Button>
      </div>
    </nav>
  );
}
