'use client';

import { Icon } from '../ui/icon';
import { DEFAULT_FILTERS, type AnalysisFilters, type Granularity, type PeriodPreset } from '@/lib/analysis';
import { useLocale } from '@/lib/i18n/locale-provider';
import { HAZARD_CLASSES, ROUTES, type HazardClass, type Route } from '@/lib/types';
import { cn } from '@/lib/utils';

const PERIODS: PeriodPreset[] = ['7', '30', '90', 'all', 'custom'];
const GRANULARITIES: Granularity[] = ['day', 'week', 'month'];

type Props = {
  value: AnalysisFilters;
  onChange: (patch: Partial<AnalysisFilters>) => void;
  onReset: () => void;
};

function chipClass(active: boolean) {
  return cn(
    'type-label inline-flex min-h-9 items-center rounded-full px-3.5 font-semibold transition-colors duration-200',
    active
      ? 'bg-primary text-on-primary shadow-sm'
      : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface',
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <span className="type-label font-semibold text-on-surface-variant">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="type-label font-semibold text-on-surface-variant">{label}</span>
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="type-label h-9 rounded-full border border-outline bg-surface-container-high px-3 text-on-surface"
      />
    </label>
  );
}

export function AnalysisFilterBar({ value, onChange, onReset }: Props) {
  const { t } = useLocale();
  const isDefault =
    value.period === DEFAULT_FILTERS.period &&
    value.granularity === DEFAULT_FILTERS.granularity &&
    value.route === DEFAULT_FILTERS.route &&
    value.classe === DEFAULT_FILTERS.classe;

  return (
    <div className="flex flex-col gap-4 rounded-[28px] border border-outline/50 bg-surface-container p-4 sm:p-5">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <FilterGroup label={t('filter.period')}>
          {PERIODS.map((period) => (
            <button
              key={period}
              type="button"
              aria-pressed={value.period === period}
              onClick={() => onChange({ period })}
              className={chipClass(value.period === period)}
            >
              {t(`filter.period.${period}`)}
            </button>
          ))}
        </FilterGroup>

        {value.period === 'custom' && (
          <div className="flex flex-wrap items-end gap-3">
            <DateField label={t('filter.from')} value={value.from} onChange={(from) => onChange({ from })} />
            <DateField label={t('filter.to')} value={value.to} onChange={(to) => onChange({ to })} />
          </div>
        )}

        <FilterGroup label={t('filter.granularity')}>
          {GRANULARITIES.map((granularity) => (
            <button
              key={granularity}
              type="button"
              aria-pressed={value.granularity === granularity}
              onClick={() => onChange({ granularity })}
              className={chipClass(value.granularity === granularity)}
            >
              {t(`filter.gran.${granularity}`)}
            </button>
          ))}
        </FilterGroup>

        <FilterGroup label={t('filter.route')}>
          {(['all', ...ROUTES] as const).map((route) => (
            <button
              key={route}
              type="button"
              aria-pressed={value.route === route}
              onClick={() => onChange({ route: route as Route | 'all' })}
              className={chipClass(value.route === route)}
            >
              {route === 'all' ? t('filter.all') : route}
            </button>
          ))}
        </FilterGroup>

        <label className="flex flex-col gap-2">
          <span className="type-label font-semibold text-on-surface-variant">{t('filter.classe')}</span>
          <select
            value={value.classe}
            onChange={(event) => onChange({ classe: event.target.value as HazardClass | 'all' })}
            className="type-label h-9 rounded-full border border-outline bg-surface-container-high px-3 font-semibold text-on-surface"
          >
            <option value="all">{t('filter.all')}</option>
            {HAZARD_CLASSES.map((classe) => (
              <option key={classe} value={classe}>
                {t(`hazard.${classe}`)}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={onReset}
          disabled={isDefault}
          className="type-label ms-auto inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 font-semibold text-primary transition-colors hover:bg-primary-container/50 disabled:opacity-40"
        >
          <Icon name="restart_alt" size={20} />
          {t('filter.reset')}
        </button>
      </div>
    </div>
  );
}
