'use client';

import { Star } from 'lucide-react';
import { useT } from '@/lib/i18n';
import { STAR_COLORS } from '@/lib/domain';

/** Note 1 (risque élevé) à 5 (risque faible). Le chiffre accompagne toujours les étoiles. */
export function StarRating({ value, size = 16 }: { value: number; size?: number }) {
  const t = useT();
  const color = STAR_COLORS[value] ?? 'var(--muted)';
  return (
    <span role="img" aria-label={t('stars', { n: value })} className="inline-flex items-center gap-1.5">
      <span aria-hidden className="inline-flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} size={size} strokeWidth={2} fill={i <= value ? color : 'none'} stroke={i <= value ? color : 'var(--muted)'} />
        ))}
      </span>
      <span aria-hidden className="text-sm font-semibold tabular-nums">{value}/5</span>
    </span>
  );
}

/** Légende de l'échelle, avec le repère iRAP et la mise en garde de statut. */
export function StarScale() {
  const t = useT();
  const rows = [5, 4, 3, 2, 1];
  return (
    <div className="grid gap-3 rounded-card border border-edge bg-surface p-5">
      <h3 className="font-semibold">{t('starScaleTitle')}</h3>
      <ul className="grid gap-2">
        {rows.map((n) => (
          <li key={n} className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full" style={{ background: STAR_COLORS[n] }} aria-hidden />
            <StarRating value={n} size={14} />
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">{t('starScaleBody')}</p>
      <p className="text-sm text-muted">{t('starUNTarget')}</p>
      <p className="text-xs text-muted">{t('starNotComparable')}</p>
      <p className="text-xs font-semibold text-muted">{t('estimateDisclaimer')}</p>
    </div>
  );
}
