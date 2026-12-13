import type { MessageKey } from '@/lib/i18n/messages';
import type { TranslateFn } from '@/lib/i18n/locale';
import type { HazardClass } from '@/lib/types';

type CostOption = { amount: number; qualifier?: 'cost.lt1m' | 'cost.gt1m' };

export type CountermeasureId =
  | 'obstacles'
  | 'retenue'
  | 'accotement'
  | 'barriere'
  | 'balises'
  | 'trottoir'
  | 'passage'
  | 'ilot'
  | 'giratoire'
  | 'tourne'
  | 'chaussee'
  | 'debrisRemoval';

export type Countermeasure = {
  labelKey: MessageKey;
  options: CostOption[] | null;
  unit: 'unit.perKmPerSide' | 'unit.perKm' | 'unit.perUnit' | 'unit.perCrossing' | null;
};

/** Indicative costs from the Medenine study, TTC, in dinars. Source: rapport d’étude de Médenine. */
export const COUNTERMEASURES: Record<CountermeasureId, Countermeasure> = {
  obstacles: { labelKey: 'cm.obstacles', options: [{ amount: 10_000 }], unit: 'unit.perKmPerSide' },
  retenue: { labelKey: 'cm.retenue', options: [{ amount: 110_000 }], unit: 'unit.perKmPerSide' },
  accotement: {
    labelKey: 'cm.accotement',
    options: [
      { amount: 60_000, qualifier: 'cost.lt1m' },
      { amount: 90_000, qualifier: 'cost.gt1m' },
    ],
    unit: 'unit.perKmPerSide',
  },
  barriere: { labelKey: 'cm.barriere', options: [{ amount: 53_550 }], unit: 'unit.perKm' },
  balises: { labelKey: 'cm.balises', options: [{ amount: 2_000 }], unit: 'unit.perKm' },
  trottoir: { labelKey: 'cm.trottoir', options: [{ amount: 90_000 }], unit: 'unit.perKm' },
  passage: { labelKey: 'cm.passage', options: [{ amount: 2_500 }], unit: 'unit.perUnit' },
  ilot: { labelKey: 'cm.ilot', options: [{ amount: 200 }], unit: 'unit.perUnit' },
  giratoire: { labelKey: 'cm.giratoire', options: [{ amount: 35_000 }], unit: 'unit.perCrossing' },
  tourne: { labelKey: 'cm.tourne', options: [{ amount: 30_000 }], unit: 'unit.perCrossing' },
  chaussee: { labelKey: 'cm.chaussee', options: null, unit: null },
  debrisRemoval: { labelKey: 'cm.debrisRemoval', options: null, unit: null },
};

/** Indicative mapping from the dominant hazard to the proposed countermeasure. Engineering confirms it. */
export const HAZARD_COUNTERMEASURE: Record<HazardClass, CountermeasureId> = {
  obstacle_lateral: 'obstacles',
  glissiere: 'retenue',
  ralentisseur: 'passage',
  nid_de_poule: 'chaussee',
  fissure: 'chaussee',
  debris: 'debrisRemoval',
};

export const PRICED_CATALOGUE: CountermeasureId[] = [
  'obstacles',
  'retenue',
  'accotement',
  'barriere',
  'balises',
  'trottoir',
  'passage',
  'ilot',
  'giratoire',
  'tourne',
];

export function formatCost(
  countermeasure: Countermeasure,
  t: TranslateFn,
  formatNumber: (value: number) => string,
): string | null {
  if (!countermeasure.options || !countermeasure.unit) return null;
  const amounts = countermeasure.options
    .map((option) => {
      const qualifier = option.qualifier ? ` ${t(option.qualifier)}` : '';
      return `${formatNumber(option.amount)} ${t('cost.dt')}${qualifier}`;
    })
    .join(` ${t('cost.or')} `);
  return `${amounts} ${t(countermeasure.unit)}`;
}
