'use client';

import { Icon } from './icon';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useLocale } from '@/lib/i18n/locale-provider';
import { cn } from '@/lib/utils';

export function LoadingBlock({ className, lines = 3 }: { className?: string; lines?: number }) {
  const { t } = useLocale();
  return (
    <div role="status" aria-live="polite" className={cn('flex flex-col gap-3', className)}>
      <span className="sr-only">{t('common.loading')}</span>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className={cn('h-4 rounded-md', index === 0 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}

export function ErrorState({ onRetry, className }: { onRetry: () => void; className?: string }) {
  const { t } = useLocale();
  return (
    <div
      role="alert"
      className={cn('flex flex-col items-start gap-3 rounded-lg bg-error-container p-4 text-on-error-container', className)}
    >
      <div className="flex items-center gap-2">
        <Icon name="error" size={20} />
        <p className="type-label">{t('common.error')}</p>
      </div>
      <p className="type-body">{t('common.errorHint')}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <Icon name="refresh" size={16} />
        {t('common.retry')}
      </Button>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  className,
}: {
  icon: string;
  title: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-4 py-10 text-center', className)}>
      <span className="flex size-14 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant">
        <Icon name={icon} size={24} />
      </span>
      <p className="type-title text-on-surface">{title}</p>
      {children}
    </div>
  );
}
