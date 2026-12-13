'use client';

import { Icon } from '../ui/icon';
import { PageHeader } from '../ui/page-header';
import { MODEL_VALIDATED_AT, MODEL_VERSION } from '@/lib/data/config';
import { useLocale } from '@/lib/i18n/locale-provider';
import type { MessageKey } from '@/lib/i18n/messages';

/** Critères d'acceptation du cahier des charges (§4). Une cible n'est jamais affichée comme un résultat. */
const CRITERIA: MessageKey[] = ['model.c1', 'model.c2', 'model.c3'];

export function ModelPanel() {
  const { t, locale } = useLocale();
  const validated = MODEL_VALIDATED_AT ? new Date(MODEL_VALIDATED_AT) : null;

  return (
    <div className="flex flex-col gap-6 p-3 sm:p-6">
      <PageHeader title={t('model.title')} subtitle={t('model.sub')} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section className="flex flex-col gap-4 rounded-3xl bg-secondary-container p-6 text-on-secondary-container">
          <span className="grid size-12 place-items-center rounded-2xl bg-surface-container text-secondary">
            <Icon name="model_training" size={24} />
          </span>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-surface-container p-4">
              <p className="type-label text-on-surface-variant">{t('model.version')}</p>
              <p className="type-title mt-1 font-semibold">{MODEL_VERSION ?? t('common.notMeasured')}</p>
            </div>
            <div className="rounded-2xl bg-surface-container p-4">
              <p className="type-label text-on-surface-variant">{t('model.validatedAt')}</p>
              <p className="type-title mt-1 font-semibold">
                {validated
                  ? new Intl.DateTimeFormat(locale === 'ar' ? 'ar-TN-u-nu-latn' : 'fr-TN', { dateStyle: 'long' }).format(validated)
                  : t('common.notMeasured')}
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="criteria-title" className="flex flex-col gap-3 rounded-3xl bg-surface-container p-6">
          <h2 id="criteria-title" className="type-title">{t('model.criteria')}</h2>
          <ul className="flex flex-col gap-3">
            {CRITERIA.map((key) => (
              <li key={key} className="flex items-center justify-between gap-4 rounded-2xl bg-surface p-4">
                <span className="type-body">{t(key)}</span>
                <span className="type-label inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface-container-high px-3 py-1 font-semibold text-on-surface-variant">
                  <Icon name="hourglass_empty" size={16} />
                  {t('model.pending')}
                </span>
              </li>
            ))}
          </ul>
          <p className="type-label text-on-surface-variant">{t('model.note')}</p>
        </section>
      </div>
    </div>
  );
}
