'use client';

import Link from 'next/link';
import { Icon } from '@/components/admin/ui/icon';
import { useLocale } from '@/lib/i18n/locale-provider';
import { landingCopy } from '@/lib/landing-copy';
import { DetectionHud } from './detection-hud';

function rise(delay: number) {
  return { animationDelay: `${delay}ms` };
}

export function Hero() {
  const { locale } = useLocale();
  const copy = landingCopy(locale).hero;

  return (
    <section aria-labelledby="hero-title" className="px-4 pb-16 pt-10 md:px-6 md:pb-24 md:pt-16">
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col gap-7 lg:col-span-5">
          <p
            className="animate-rs-rise flex w-fit items-center gap-2 rounded-full border border-outline bg-surface-container px-3 py-1.5 text-sm font-medium text-on-surface-variant"
            style={rise(0)}
          >
            <span className="relative flex size-2">
              <span className="animate-rs-pulse-ring absolute inset-0 rounded-full bg-primary" />
              <span className="relative size-2 rounded-full bg-primary" />
            </span>
            {copy.eyebrow}
          </p>

          <h1
            id="hero-title"
            className="animate-rs-rise text-balance text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl xl:text-6xl"
            style={rise(90)}
          >
            {copy.title}
          </h1>

          <p
            className="animate-rs-rise max-w-xl text-pretty text-base leading-relaxed text-on-surface-variant md:text-lg"
            style={rise(180)}
          >
            {copy.lead}
          </p>

          <div className="animate-rs-rise flex flex-wrap items-center gap-3" style={rise(270)}>
            <Link
              href="/admin"
              className="group flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-on-primary shadow-lg shadow-primary/25 transition-transform hover:scale-[1.03]"
            >
              {copy.primary}
              <Icon
                name="arrow_forward"
                size={20}
                className="transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
              />
            </Link>
            <a
              href="#fonctionnement"
              className="flex items-center gap-2 rounded-full border border-outline-strong px-6 py-3.5 text-sm font-semibold transition-colors hover:bg-surface-container-high"
            >
              <Icon name="play_circle" size={20} />
              {copy.secondary}
            </a>
          </div>

          <dl className="animate-rs-rise grid grid-cols-3 gap-4 border-t border-outline pt-6" style={rise(360)}>
            {copy.proof.map((item) => (
              <div key={item.label} className="flex flex-col gap-1">
                <dt className="order-2 text-xs leading-snug text-on-surface-variant md:text-sm">{item.label}</dt>
                <dd className="order-1 text-2xl font-bold tracking-tight md:text-3xl">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="animate-rs-rise lg:col-span-7" style={rise(200)}>
          <DetectionHud />
        </div>
      </div>
    </section>
  );
}
