'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/admin/ui/icon';
import { useLocale } from '@/lib/i18n/locale-provider';
import { landingCopy } from '@/lib/landing-copy';
import { Reveal, SectionHeading, useInView, useReducedMotion } from './motion';

/** Compteur animé une seule fois à l'entrée dans le viewport. */
function CountUp({ to, decimals, prefix, suffix }: { to: number; decimals: number; prefix: string; suffix: string }) {
  const [ref, inView] = useInView<HTMLSpanElement>(0.5);
  const reduced = useReducedMotion();
  const [value, setValue] = useState(reduced ? to : 0);

  useEffect(() => {
    if (!inView || reduced) return;
    let raf = 0;
    const start = performance.now();
    const duration = 1300;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setValue(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduced, to]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
}

export function Impact() {
  const { locale } = useLocale();
  const copy = landingCopy(locale).impact;
  return (
    <section id="impact" aria-labelledby="impact-title" className="scroll-mt-24 bg-surface-container-low px-4 py-20 md:px-6 md:py-28">
      <div className="mx-auto flex max-w-7xl flex-col gap-12">
        <SectionHeading id="impact-title" eyebrow={copy.eyebrow} title={copy.title} lead={copy.lead} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {copy.stats.map((stat, index) => (
            <Reveal key={stat.label} delay={index * 80}>
              <div className="flex h-full flex-col gap-3 rounded-3xl bg-surface p-6">
                <p className="type-display text-primary">
                  <CountUp to={stat.value} decimals={stat.decimals} prefix={stat.prefix} suffix={stat.suffix} />
                </p>
                <p className="type-body text-on-surface-variant">{stat.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal>
          <figure className="flex flex-col gap-3 border-s-4 border-primary ps-6">
            <blockquote className="type-title text-balance">{copy.quote}</blockquote>
            <figcaption className="type-label text-on-surface-variant">{copy.source}</figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}

/** Pseudo-aléatoire déterministe : la même démonstration à chaque rendu (pas de hasard visible). */
function riskAt(seed: number, index: number): number {
  const x = Math.sin(seed * 9301 + index * 49297) * 233280;
  return Math.abs(x - Math.floor(x));
}

export function Network() {
  const { locale } = useLocale();
  const copy = landingCopy(locale).network;
  const routes = Object.values(copy.routes);
  return (
    <section id="reseau" aria-labelledby="network-title" className="scroll-mt-24 px-4 py-20 md:px-6 md:py-28">
      <div className="mx-auto flex max-w-7xl flex-col gap-12">
        <SectionHeading id="network-title" eyebrow={copy.eyebrow} title={copy.title} lead={copy.lead} />
        <div className="grid gap-5 lg:grid-cols-3">
          {routes.map((route, routeIndex) => (
            <Reveal key={route.name} delay={routeIndex * 90}>
              <article className="flex h-full flex-col gap-5 rounded-3xl border border-outline bg-surface-container p-6">
                <header className="flex flex-col gap-1">
                  <h3 className="type-title font-semibold">{route.name}</h3>
                  <p className="type-label tabular-nums text-on-surface-variant">{route.range}</p>
                </header>
                <p className="type-body text-on-surface-variant">{route.desc}</p>
                <ol className="flex h-14 items-end gap-0.5" aria-label={route.name}>
                  {Array.from({ length: 48 }).map((_, index) => {
                    const level = Math.min(4, Math.floor(riskAt(routeIndex + 1, index) * 5));
                    return (
                      <li
                        key={index}
                        title={copy.segmentLabel
                          .replace('{n}', String(index + 1))
                          .replace('{pk}', `${index}00 m`)
                          .replace('{risk}', copy.risk[level])}
                        className="w-full rounded-sm bg-primary"
                        style={{ height: `${30 + level * 17}%`, opacity: 0.35 + level * 0.16 }}
                      />
                    );
                  })}
                </ol>
                <p className="type-label text-on-surface-variant">{copy.demo}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Roles() {
  const { locale } = useLocale();
  const copy = landingCopy(locale).roles;
  return (
    <section id="roles" aria-labelledby="roles-title" className="scroll-mt-24 bg-surface-container-low px-4 py-20 md:px-6 md:py-28">
      <div className="mx-auto flex max-w-7xl flex-col gap-12">
        <SectionHeading id="roles-title" eyebrow={copy.eyebrow} title={copy.title} />
        <div className="grid gap-5 lg:grid-cols-2">
          <Reveal>
            <article className="flex h-full flex-col gap-5 rounded-3xl bg-surface p-8">
              <span className="type-label w-fit rounded-full bg-secondary-container px-3 py-1 font-semibold text-on-secondary-container">
                {copy.driver.tag}
              </span>
              <h3 className="type-title font-semibold">{copy.driver.title}</h3>
              <p className="type-body text-on-surface-variant">{copy.driver.body}</p>
              <ul className="flex flex-col gap-2">
                {copy.driver.points.map((point) => (
                  <li key={point} className="type-body flex items-center gap-2">
                    <Icon name="check_circle" size={20} />
                    {point}
                  </li>
                ))}
              </ul>
              <p className="type-label mt-auto text-on-surface-variant">{copy.driver.soon}</p>
            </article>
          </Reveal>
          <Reveal delay={100}>
            <article className="flex h-full flex-col gap-5 rounded-3xl bg-primary p-8 text-on-primary">
              <span className="type-label w-fit rounded-full bg-on-primary/15 px-3 py-1 font-semibold">{copy.admin.tag}</span>
              <h3 className="type-title font-semibold">{copy.admin.title}</h3>
              <p className="type-body opacity-90">{copy.admin.body}</p>
              <ul className="flex flex-col gap-2">
                {copy.admin.points.map((point) => (
                  <li key={point} className="type-body flex items-center gap-2">
                    <Icon name="check_circle" size={20} />
                    {point}
                  </li>
                ))}
              </ul>
              <Link
                href="/admin"
                className="type-label mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-on-primary px-5 py-2.5 font-semibold text-primary transition-transform hover:-translate-y-0.5"
              >
                {copy.admin.cta}
                <Icon name="arrow_forward" size={20} />
              </Link>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function Privacy() {
  const { locale } = useLocale();
  const copy = landingCopy(locale).privacy;
  return (
    <section id="confidentialite" aria-labelledby="privacy-title" className="scroll-mt-24 px-4 py-20 md:px-6 md:py-28">
      <div className="mx-auto flex max-w-7xl flex-col gap-12">
        <SectionHeading id="privacy-title" eyebrow={copy.eyebrow} title={copy.title} />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {copy.items.map((item, index) => (
            <Reveal key={item.title} delay={index * 70}>
              <li className="flex h-full flex-col gap-4 rounded-3xl border border-outline bg-surface-container p-6">
                <span className="grid size-11 place-items-center rounded-2xl bg-primary-container text-on-primary-container">
                  <Icon name={item.icon} size={24} />
                </span>
                <h3 className="type-title text-lg font-semibold">{item.title}</h3>
                <p className="type-label text-on-surface-variant">{item.body}</p>
              </li>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function FinalCta() {
  const { locale } = useLocale();
  const copy = landingCopy(locale);
  return (
    <section aria-labelledby="cta-title" className="px-4 pb-20 md:px-6 md:pb-28">
      <Reveal>
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-8 rounded-[2rem] bg-primary-container p-8 text-on-primary-container md:flex-row md:items-center md:justify-between md:p-14">
          <div className="flex max-w-2xl flex-col gap-3">
            <h2 id="cta-title" className="type-headline text-balance">{copy.cta.title}</h2>
            <p className="type-body opacity-90">{copy.cta.body}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/admin" className="type-label inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-on-primary">
              {copy.cta.primary}
              <Icon name="arrow_forward" size={20} />
            </Link>
            <a href="#fonctionnement" className="type-label inline-flex items-center rounded-full border border-on-primary-container/40 px-6 py-3 font-semibold">
              {copy.cta.secondary}
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function LandingFooter() {
  const { locale } = useLocale();
  const copy = landingCopy(locale).footer;
  return (
    <footer className="border-t border-outline px-4 py-8 md:px-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 text-sm text-on-surface-variant md:flex-row md:items-center md:justify-between">
        <p>{copy.tagline}</p>
        <p>{copy.rights}</p>
      </div>
    </footer>
  );
}
