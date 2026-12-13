'use client';

import { Icon } from './icon';
import { useLocale } from '@/lib/i18n/locale-provider';
import { bandLabelKey } from '@/lib/i18n/labels';
import { confidenceBand, type ConfidenceBand } from '@/lib/metrics';
import { STAR_COLORS, STAR_INK, type StarLevel } from '@/lib/design/palette';
import type { DetectionStatus, HazardClass, Role, Severity } from '@/lib/types';
import { cn } from '@/lib/utils';

const CHIP = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-sm font-semibold';

export function SeverityChip({ severity }: { severity: Severity }) {
  const { t } = useLocale();
  const tone: Record<Severity, string> = {
    elevee: 'bg-error-container text-on-error-container',
    moyenne: 'bg-tertiary-container text-on-tertiary-container',
    faible: 'bg-surface-container-highest text-on-surface-variant',
  };
  return <span className={cn(CHIP, tone[severity])}>{t(`severity.${severity}`)}</span>;
}

export function StatusChip({ status }: { status: DetectionStatus }) {
  const { t } = useLocale();
  const tone: Record<DetectionStatus, string> = {
    a_valider: 'bg-tertiary-container text-on-tertiary-container',
    valide: 'bg-success-container text-on-success-container',
    rejete: 'bg-error-container text-on-error-container',
  };
  return <span className={cn(CHIP, tone[status])}>{t(`status.${status}`)}</span>;
}

export function HazardLabel({ classe }: { classe: HazardClass }) {
  const { t } = useLocale();
  return <span className="type-body font-medium">{t(`hazard.${classe}`)}</span>;
}

export function BandChip({ confidence }: { confidence: number }) {
  const { t } = useLocale();
  const band = confidenceBand(confidence);
  const tone: Record<ConfidenceBand, string> = {
    validated: 'bg-success-container text-on-success-container',
    check: 'bg-tertiary-container text-on-tertiary-container',
    manual: 'bg-surface-container-highest text-on-surface',
  };
  const iconName: Record<ConfidenceBand, string> = { validated: 'verified', check: 'visibility', manual: 'edit' };
  return (
    <span className={cn(CHIP, tone[band])}>
      <Icon name={iconName[band]} size={16} />
      {t(bandLabelKey(band))}
    </span>
  );
}

export function StarBadge({ value, className }: { value: number | null; className?: string }) {
  const { t } = useLocale();
  if (value === null) {
    return <span className={cn(CHIP, 'bg-surface-container-highest text-on-surface-variant')}>{t('stars.unrated')}</span>;
  }
  const level = Math.min(5, Math.max(1, Math.round(value))) as StarLevel;
  return (
    <span
      role="img"
      className={cn(CHIP, className)}
      style={{ backgroundColor: STAR_COLORS[level], color: STAR_INK[level] }}
      aria-label={t('stars.value', { n: level })}
    >
      <Icon name="star" filled size={16} />
      <span aria-hidden="true">{level}</span>
    </span>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  const { t } = useLocale();
  const tone: Record<Role, string> = {
    admin: 'bg-secondary-container text-on-secondary-container',
    conducteur: 'bg-surface-container-highest text-on-surface',
  };
  return <span className={cn(CHIP, tone[role])}>{t(`role.${role}`)}</span>;
}
