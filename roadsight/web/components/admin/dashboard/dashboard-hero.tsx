'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '../ui/icon';
import { SegmentedControl, type SegmentOption } from '../ui/segmented-control';
import { useLocale } from '@/lib/i18n/locale-provider';
import { USAGER_LABEL } from '@/lib/i18n/labels';
import { USAGERS, type Usager } from '@/lib/types';

const USAGER_ICON: Record<Usager, string> = {
  voiture: 'directions_car',
  moto: 'two_wheeler',
  velo: 'pedal_bike',
  pieton: 'directions_walk',
};

function StepButton({ label, icon, onClick }: { label: string; icon: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-on-primary/15 text-on-primary transition-[transform,background-color] duration-200 hover:bg-on-primary/25 motion-safe:active:scale-90"
    >
      <Icon name={icon} size={20} className="rtl:rotate-180" />
    </button>
  );
}

export function DashboardHero({
  usager,
  onUsagerChange,
}: {
  usager: Usager;
  onUsagerChange: (usager: Usager) => void;
}) {
  const { t } = useLocale();
  const options: SegmentOption<Usager>[] = USAGERS.map((value) => ({
    value,
    label: t(USAGER_LABEL[value]),
    icon: USAGER_ICON[value],
  }));
  const index = USAGERS.indexOf(usager);
  const step = (delta: number) => onUsagerChange(USAGERS[(index + delta + USAGERS.length) % USAGERS.length]);

  return (
    <section
      aria-labelledby="dash-title"
      className="animate-enter relative isolate flex flex-col gap-8 overflow-hidden rounded-[28px] bg-primary p-6 text-on-primary md:p-8 lg:flex-row lg:items-end lg:justify-between"
    >
      <Image
        src="/images/hero-road.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover opacity-60"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-br from-primary via-primary/85 to-primary/55" />

      <div className="relative flex min-w-0 max-w-2xl flex-col gap-3">
        <p className="type-label flex items-center gap-2 text-on-primary/85">
          <Icon name="location_on" size={16} />
          {t('hero.kicker')}
        </p>
        <h1 id="dash-title" className="type-display text-balance">
          {t('dash.title')}
        </h1>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link
            href="/admin/review"
            className="type-label inline-flex min-h-11 items-center gap-2 rounded-full bg-on-primary px-5 font-semibold text-primary transition-transform duration-200 motion-safe:hover:-translate-y-0.5"
          >
            <Icon name="fact_check" size={20} />
            {t('hero.cta.review')}
          </Link>
          <Link
            href="/admin/exports"
            className="type-label inline-flex min-h-11 items-center gap-2 rounded-full border border-on-primary/40 px-5 font-semibold transition-colors hover:bg-on-primary/10"
          >
            <Icon name="download" size={20} />
            {t('hero.cta.exports')}
          </Link>
        </div>
      </div>

      <div className="relative flex w-full items-center gap-2 lg:w-[32rem]">
        <StepButton label={t('pager.prev')} icon="chevron_left" onClick={() => step(-1)} />
        <SegmentedControl
          label={t('filter.usager')}
          options={options}
          value={usager}
          onChange={onUsagerChange}
          className="min-w-0 flex-1"
        />
        <StepButton label={t('pager.next')} icon="chevron_right" onClick={() => step(1)} />
      </div>
    </section>
  );
}
