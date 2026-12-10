'use client';

import { AlertCircle, AlertTriangle, CircleCheck, CircleX, Circle } from 'lucide-react';
import { useT } from '@/lib/i18n';
import { confidenceBand, type Classe, type Gravite, type Statut } from '@/lib/domain';
import { Badge } from './ui';

/** Gravité : toujours icône + libellé, jamais la couleur seule. */
export function SeverityBadge({ gravite }: { gravite: Gravite }) {
  const t = useT();
  if (gravite === 'elevee') return <Badge tone="danger" icon={<AlertTriangle size={14} aria-hidden />}>{t('sevElevee')}</Badge>;
  if (gravite === 'moyenne') return <Badge tone="warn" icon={<AlertCircle size={14} aria-hidden />}>{t('sevMoyenne')}</Badge>;
  return <Badge tone="success" icon={<Circle size={14} aria-hidden />}>{t('sevFaible')}</Badge>;
}

/** Confiance : seuils du cahier des charges, section 7.1. */
export function ConfidenceChip({ value }: { value: number }) {
  const t = useT();
  const band = confidenceBand(value);
  const label = band === 'high' ? t('confHigh') : band === 'mid' ? t('confMid') : t('confLow');
  const tone = band === 'high' ? 'success' : band === 'mid' ? 'info' : 'neutral';
  return (
    <Badge tone={tone}>
      <span className="tabular-nums">{value.toFixed(2)}</span>
            <span className="text-xs">{label}</span>
    </Badge>
  );
}

export function StatusBadge({ statut }: { statut: Statut }) {
  const t = useT();
  if (statut === 'valide') return <Badge tone="success" icon={<CircleCheck size={14} aria-hidden />}>{t('stValide')}</Badge>;
  if (statut === 'rejete') return <Badge tone="danger" icon={<CircleX size={14} aria-hidden />}>{t('stRejete')}</Badge>;
  return <Badge tone="info" icon={<Circle size={14} aria-hidden />}>{t('stAValider')}</Badge>;
}

export function ClassLabel({ classe }: { classe: Classe }) {
  const t = useT();
  return <span>{t(`cls_${classe}` as const)}</span>;
}
