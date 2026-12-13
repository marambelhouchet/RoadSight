'use client';

import type { ReactNode } from 'react';
import { Icon } from '../ui/icon';
import { BandChip, HazardLabel, SeverityChip } from '../ui/chips';
import { RejectButton, ValidateButton } from './decision-buttons';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useLocale } from '@/lib/i18n/locale-provider';
import { formatPk } from '@/lib/pk';
import type { ReviewItem } from '@/lib/types';

type ReviewDetailDialogProps = {
  item: ReviewItem | undefined;
  position: number;
  total: number;
  disabled: boolean;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onValidate: () => void;
  onReject: () => void;
};

export function ReviewDetailDialog({
  item,
  position,
  total,
  disabled,
  onClose,
  onPrevious,
  onNext,
  onValidate,
  onReject,
}: ReviewDetailDialogProps) {
  const { t, format } = useLocale();

  return (
    <Dialog open={item !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        {item && (
          <>
            <DialogHeader>
              <DialogTitle>{t('review.detailTitle', { id: item.id })}</DialogTitle>
              <DialogDescription>{t('review.hint')}</DialogDescription>
            </DialogHeader>

            <img
              src={item.image_url}
              alt={t('review.thumbnail', { id: item.id })}
              className="max-h-96 w-full rounded-lg bg-surface-container-high object-contain"
            />

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailField label={t('table.class')}>
                <HazardLabel classe={item.classe} />
              </DetailField>
              <DetailField label={t('table.severity')}>
                <SeverityChip severity={item.gravite} />
              </DetailField>
              <DetailField label={t('table.confidence')}>
                <div className="flex flex-col items-start gap-1">
                  <span className="font-semibold tabular-nums">{format.decimal(item.confiance)}</span>
                  <BandChip confidence={item.confiance} />
                </div>
              </DetailField>
              <DetailField label={`${t('table.route')} · ${t('table.pk')}`}>
                <span className="tabular-nums">
                  {item.route} · {formatPk(item.pk)}
                </span>
              </DetailField>
              <DetailField label={t('table.date')}>
                <span className="tabular-nums">{format.dateTime(item.horodatage)}</span>
              </DetailField>
            </dl>

            <DialogFooter className="flex-wrap sm:justify-between">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={disabled || position <= 1} onClick={onPrevious}>
                  <Icon name="chevron_left" size={20} />
                  {t('review.prev')}
                </Button>
                <span className="type-label tabular-nums text-on-surface-variant">
                  {t('review.detailPosition', { n: format.number(position), total: format.number(total) })}
                </span>
                <Button variant="outline" size="sm" disabled={disabled || position >= total} onClick={onNext}>
                  {t('review.next')}
                  <Icon name="chevron_right" size={20} />
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <RejectButton size="sm" disabled={disabled} onClick={onReject}>
                  <Icon name="close" size={20} />
                  {t('review.reject')}
                </RejectButton>
                <ValidateButton size="sm" disabled={disabled} onClick={onValidate}>
                  <Icon name="check" size={20} />
                  {t('review.validate')}
                </ValidateButton>
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg bg-surface p-3">
      <dt className="type-label text-on-surface-variant">{label}</dt>
      <dd className="flex items-center">{children}</dd>
    </div>
  );
}
