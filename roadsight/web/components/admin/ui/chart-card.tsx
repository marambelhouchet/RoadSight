'use client';

import { useState, type ReactNode } from 'react';
import { Icon } from './icon';
import { ErrorState, LoadingBlock } from './states';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/lib/i18n/locale-provider';
import { cn } from '@/lib/utils';

export type CardStatus = 'loading' | 'error' | 'ready';

type ChartCardProps = {
  title: string;
  subtitle: string;
  summary: string;
  fileName: string;
  status: CardStatus;
  onRetry: () => void;
  table: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

export function ChartCard({
  title,
  subtitle,
  summary,
  fileName,
  status,
  onRetry,
  table,
  children,
  footer,
  className,
}: ChartCardProps) {
  const { t } = useLocale();
  const titleId = `${fileName}-title`;
  const [showTable, setShowTable] = useState(false);

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'flex min-w-0 flex-col gap-5 rounded-[28px] border border-outline/50 bg-surface-container p-5 shadow-sm transition-shadow duration-300 hover:shadow-md sm:p-6',
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={titleId} className="type-title text-balance">
            {title}
          </h2>
          <p className="type-label font-normal text-on-surface-variant text-pretty">{subtitle}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={showTable}
          disabled={status !== 'ready'}
          onClick={() => setShowTable((value) => !value)}
          className="rounded-full"
        >
          <Icon name={showTable ? 'bar_chart' : 'table_chart'} size={16} />
          {showTable ? t('common.showChart') : t('common.showTable')}
        </Button>
      </header>

      {status === 'loading' && <LoadingBlock lines={5} />}
      {status === 'error' && <ErrorState onRetry={onRetry} />}
      {status === 'ready' && (
        <>
          <p className="sr-only">{summary}</p>
          {showTable ? <div className="overflow-x-auto">{table}</div> : <div className="min-w-0">{children}</div>}
        </>
      )}
      {status === 'ready' && footer}
    </section>
  );
}
