'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { ArrowRight, Gauge, MapPinned, Radar, ScanLine, Star } from 'lucide-react';
import { useT } from '@/lib/i18n';
import { STAR_COLORS } from '@/lib/domain';

/* ---------- Primitives d'interaction ---------- */

function useInView<T extends Element>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); io.disconnect(); } },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, inView };
}

/** Révèle un bloc en fondu + glissement à l'entrée dans le viewport. */
function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const { ref, inView } = useInView<HTMLDivElement>(0.15);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${
        inView ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

/** Compteur animé (ease-out cubique), désactivé si mouvements réduits. */
function CountUp({ to, suffix = '' }: { to: number; suffix?: string }) {
  const { ref, inView } = useInView<HTMLSpanElement>(0.5);
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setValue(to); return; }
    let raf = 0;
    const start = performance.now();
    const duration = 1400;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setValue(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to]);
  return <span ref={ref} className="tabular-nums">{value}{suffix}</span>;
}

/** Carte qui s'incline et fait apparaître un reflet suivant le curseur. */
function TiltCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${(0.5 - y) * 7}deg`);
    el.style.setProperty('--ry', `${(x - 0.5) * 9}deg`);
    el.style.setProperty('--sx', `${x * 100}%`);
    el.style.setProperty('--sy', `${y * 100}%`);
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };
  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`group relative h-full transform-gpu transition-transform duration-300 ease-out will-change-transform motion-reduce:transform-none ${className}`}
      style={{ transform: 'perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))' }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: 'radial-gradient(420px circle at var(--sx, 50%) var(--sy, 50%), rgba(255,255,255,0.16), transparent 60%)' }}
      />
      {children}
    </div>
  );
}

/* ---------- Scène de route (hero) ---------- */

function RoadScene({ labels }: { labels: { detect: string; nid: string; glissiere: string; obstacle: string } }) {
  return (
    <div className="relative h-[430px] w-full md:h-[520px] [mask-image:linear-gradient(to_bottom,#000_72%,transparent)]">
      {/* Halo de fond */}
      <div aria-hidden className="absolute left-1/2 top-1/2 h-[120%] w-[120%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(16,185,129,0.28),transparent)] blur-2xl" />

      {/* Route en perspective */}
      <svg viewBox="0 0 1000 600" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="asphalt" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#21382f" />
            <stop offset="1" stopColor="#122a22" />
          </linearGradient>
          <linearGradient id="scanline" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6ee7b7" stopOpacity="0" />
            <stop offset="0.5" stopColor="#6ee7b7" stopOpacity="0.28" />
            <stop offset="1" stopColor="#6ee7b7" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="edge" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#6ee7b7" stopOpacity="0.9" />
            <stop offset="1" stopColor="#6ee7b7" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <path d="M-180 600 L430 250 L570 250 L1180 600 Z" fill="url(#asphalt)" />
        <path d="M-180 600 L430 250" stroke="url(#edge)" strokeWidth="3" fill="none" />
        <path d="M1180 600 L570 250" stroke="url(#edge)" strokeWidth="3" fill="none" />
        {/* Bords de chaussée en néon */}
        <path d="M-180 600 L430 250" stroke="#34d399" strokeWidth="2" fill="none" opacity="0.7" filter="url(#neon)" />
        <path d="M1180 600 L570 250" stroke="#34d399" strokeWidth="2" fill="none" opacity="0.7" filter="url(#neon)" />
        {/* Balises latérales (perspective) */}
        {[0.25, 0.45, 0.62, 0.78, 0.9].map((k, i) => {
          const y = 250 + (600 - 250) * k;
          const xl = 430 - (430 + 180) * (1 - k) * 0 - (430 + 180) * (1 - k);
          const xr = 570 + (1180 - 570) * (1 - k);
          return (
            <g key={i} filter="url(#neon)">
              <circle cx={xl * 0.98 + 10} cy={y} r={2 + k * 4} fill="#6ee7b7" opacity={0.5 + k * 0.5} />
              <circle cx={xr} cy={y} r={2 + k * 4} fill="#6ee7b7" opacity={0.5 + k * 0.5} />
            </g>
          );
        })}
        {/* Marquage central néon */}
        <path
          d="M500 600 L500 262"
          stroke="#fde047"
          strokeWidth="6"
          strokeDasharray="26 26"
          fill="none"
          className="rs-dash"
          strokeLinecap="round"
          filter="url(#neon)"
        />
        {/* Balayage du scanner */}
        <rect x="0" y="0" width="1000" height="120" className="rs-scan" fill="url(#scanline)" />
      </svg>

      {/* Cibles de détection flottantes (parallaxe au curseur) */}
      <div className="absolute inset-0 transition-transform duration-500 ease-out will-change-transform" style={{ transform: 'translate3d(calc(var(--px,0) * 22px), calc(var(--py,0) * 14px), 0)' }}>
        <Target className="left-[36%] top-[52%]" color="#ff8075" label={labels.nid} delay="0s" />
        <Target className="left-[60%] top-[44%]" color="#fbbf24" label={labels.obstacle} delay="1.2s" />
        <Target className="left-[48%] top-[70%]" color="#6ee7b7" label={labels.glissiere} delay="2.1s" />
      </div>

      {/* Carte de statut */}
      <div className="absolute start-2 top-6 rounded-card border border-white/15 bg-white/10 px-4 py-3 text-white shadow-lg backdrop-blur-md transition-transform duration-500 ease-out md:start-4" style={{ transform: 'translate3d(calc(var(--px,0) * -16px), calc(var(--py,0) * -10px), 0)' }}>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-200">
          <span className="relative flex h-2.5 w-2.5">
            <span className="rs-ping absolute inline-flex h-full w-full rounded-full bg-red-400" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
          </span>
          {labels.detect}
        </p>
        <div className="mt-2 flex items-end gap-3">
          <Gauge size={18} className="mb-1 text-emerald-200" aria-hidden />
          <span className="text-3xl font-semibold tabular-nums">68</span>
          <span className="mb-1 text-sm text-white/70">km/h</span>
        </div>
      </div>

      <div className="rs-float absolute end-2 top-28 flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white shadow-lg backdrop-blur-md md:end-6">
        <MapPinned size={16} aria-hidden className="text-amber-300" />
        <span className="tabular-nums">RN1 · PK 452+100</span>
      </div>
    </div>
  );
}

function Target({ className, color, label, delay }: { className: string; color: string; label: string; delay: string }) {
  return (
    <div className={`absolute -translate-x-1/2 -translate-y-1/2 ${className}`} style={{ animation: `rs-float 6s ease-in-out ${delay} infinite` }}>
      <div className="relative h-16 w-20 rounded-md border-2" style={{ borderColor: color, boxShadow: `0 0 24px ${color}55` }}>
        <span className="absolute -top-7 start-0 whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold text-night" style={{ background: color }}>
          {label}
        </span>
      </div>
    </div>
  );
}

/* ---------- Page d'accueil ---------- */

export function Landing() {
  const t = useT();
  const heroRef = useRef<HTMLElement>(null);

  const onHeroMove = (e: PointerEvent<HTMLElement>) => {
    const el = heroRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const onHeroLeave = () => {
    heroRef.current?.style.setProperty('--px', '0');
    heroRef.current?.style.setProperty('--py', '0');
  };

  // Titre : le dernier mot reçoit le dégradé.
  const [head, ...rest] = t('landingTitle').split(' ');
  const last = rest.pop() ?? '';
  const title = [head, ...rest].join(' ');

  const features = [
    { Icon: Radar, title: t('featDetectTitle'), body: t('featDetectBody'), tint: 'from-teal-400/25 to-teal-400/0', ring: 'text-teal-700 bg-teal-500/15 dark:text-teal-300' },
    { Icon: MapPinned, title: t('featLocateTitle'), body: t('featLocateBody'), tint: 'from-emerald-400/25 to-emerald-400/0', ring: 'text-emerald-700 bg-emerald-600/15 dark:text-emerald-300' },
    { Icon: ScanLine, title: t('featActTitle'), body: t('featActBody'), tint: 'from-amber-300/25 to-amber-300/0', ring: 'text-amber-700 bg-amber-400/20 dark:text-amber-300' },
  ];

  const proof = [
    { value: 100, label: t('f3'), color: 'text-danger' },
    { value: 96, label: t('f4'), color: 'text-orange' },
    { value: 88, label: t('f5'), color: 'text-warn' },
  ];

  return (
    <div className="overflow-hidden">
      {/* ===== HERO ===== */}
      <section
        ref={heroRef}
        onPointerMove={onHeroMove}
        onPointerLeave={onHeroLeave}
        className="relative isolate overflow-hidden bg-[#0b1914] text-white"
        style={{
          backgroundImage: `
            radial-gradient(900px 520px at 8% 0%, rgba(16,185,129,0.34), transparent 60%),
            radial-gradient(820px 620px at 92% 8%, rgba(245,158,11,0.34), transparent 62%),
            radial-gradient(760px 520px at 55% 115%, rgba(251,113,133,0.22), transparent 60%),
            linear-gradient(180deg, #0b1914 0%, #11261e 65%, #0a1511 100%)`,
        }}
      >
        {/* Grille de fond façon plan de route */}
        <div aria-hidden className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '64px 64px' }} />

        <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 pb-28 pt-14 md:pt-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-6">
          <div className="grid gap-7">
            <Reveal>
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-teal-100 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-300" aria-hidden />
                {t('heroBadge')}
              </span>
            </Reveal>
            <Reveal delay={80}>
              <h1 className="text-[42px] font-semibold leading-[1.05] tracking-tight text-white md:text-[60px]">
                {title}{' '}
                <span className="rs-gradient-text">{last}</span>
              </h1>
            </Reveal>
            <Reveal delay={160}>
              <p className="max-w-xl text-lg leading-relaxed text-white/75">{t('landingSub')}</p>
            </Reveal>
            <Reveal delay={240}>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/driver"
                  className="rs-shine group inline-flex min-h-[56px] items-center gap-2 rounded-input bg-white px-7 text-base font-semibold text-[#0b1914] shadow-[0_10px_40px_-8px_rgba(52,211,153,0.6)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_50px_-8px_rgba(52,211,153,0.8)]"
                >
                  {t('ctaStart')}
                  <ArrowRight size={18} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1 [[dir=rtl]_&]:rotate-180 [[dir=rtl]_&]:group-hover:-translate-x-1" />
                </Link>
                <Link
                  href="/map"
                  className="inline-flex min-h-[56px] items-center rounded-input border border-white/25 bg-white/5 px-7 text-base font-semibold text-white backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-white/50 hover:bg-white/10"
                >
                  {t('ctaMap')}
                </Link>
              </div>
            </Reveal>
          </div>

          <Reveal delay={200}>
            <RoadScene labels={{ detect: t('heroSceneDetect'), nid: t('cls_nid_de_poule'), glissiere: t('cls_glissiere'), obstacle: t('cls_obstacle_lateral') }} />
          </Reveal>
        </div>

        {/* Indicateurs en verre, à cheval sur la transition */}
        <div className="relative mx-auto -mb-16 max-w-[1240px] px-5">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { v: '1,19 M', l: t('heroStatDeaths'), c: 'from-rose-400 to-amber-300' },
              { v: '2 595', l: t('heroStatTunisia'), c: 'from-amber-300 to-yellow-200' },
              { v: '5,6 %', l: t('heroStatGdp'), c: 'from-emerald-300 to-teal-200' },
            ].map((k, i) => (
              <Reveal key={k.v} delay={300 + i * 90}>
                <TiltCard className="h-full">
                  <div className="h-full rounded-card border border-white/15 bg-white/[0.07] p-6 shadow-2xl backdrop-blur-xl">
                    <p dir="ltr" className={`inline-block bg-gradient-to-r ${k.c} bg-clip-text text-4xl font-semibold tabular-nums text-transparent`}>{k.v}</p>
                    <p className="mt-2 text-sm text-white/70">{k.l}</p>
                  </div>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FONCTIONNALITÉS ===== */}
      <section className="relative mx-auto max-w-[1240px] px-5 pb-24 pt-28 md:pt-32">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="rs-eyebrow text-primary">{t('howEyebrow')}</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">{t('howTitle')}</h2>
          </div>
        </Reveal>

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={i * 100} className="h-full">
              <TiltCard className="h-full">
                <div className="relative h-full overflow-hidden rounded-card border border-edge bg-surface p-7 shadow-md transition-shadow duration-300 hover:shadow-lg">
                  <div className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${f.tint}`} aria-hidden />
                  <span className={`relative grid h-12 w-12 place-items-center rounded-input transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105 ${f.ring}`}>
                    <f.Icon size={22} aria-hidden />
                  </span>
                  <p className="relative mt-6 text-xs font-semibold tabular-nums text-subtle">0{i + 1}</p>
                  <h3 className="relative mt-1 text-xl font-semibold">{f.title}</h3>
                  <p className="relative mt-2 leading-relaxed text-muted">{f.body}</p>
                </div>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===== ÉTOILES ===== */}
      <section className="relative mx-auto max-w-[1240px] px-5 pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-card bg-[#10261e] p-8 text-white shadow-lg md:p-12">
            <div aria-hidden className="absolute -end-24 -top-24 h-72 w-72 rounded-full bg-amber-300/20 blur-3xl" />
            <div aria-hidden className="absolute -bottom-28 -start-20 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl" />
            <div className="relative grid items-center gap-10 lg:grid-cols-2">
              <div>
                <h2 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">{t('starsTitle')}</h2>
                <p className="mt-4 max-w-lg text-lg text-white/75">{t('starsBody')}</p>
              </div>
              <ul className="grid gap-3" aria-label={t('starScaleTitle')}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <li key={n} className="group flex items-center gap-4 rounded-input border border-white/10 bg-white/5 px-4 py-3 transition-all duration-300 hover:translate-x-2 hover:bg-white/10 [[dir=rtl]_&]:hover:-translate-x-2">
                    <span className="flex w-16 shrink-0 items-center gap-0.5" aria-hidden>
                      {Array.from({ length: n }).map((_, k) => (
                        <Star key={k} size={13} fill={STAR_COLORS[n]} stroke={STAR_COLORS[n]} />
                      ))}
                    </span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                      <span className="block h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${n * 20}%`, background: STAR_COLORS[n] }} />
                    </span>
                    <span className="w-8 text-end text-sm font-semibold tabular-nums">{n}/5</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ===== CONSTATS ===== */}
      <section className="mx-auto max-w-[1240px] px-5 pb-24">
        <Reveal>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="rs-eyebrow text-primary">{t('proofEyebrow')}</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">{t('proofTitle')}</h2>
            </div>
          </div>
        </Reveal>
        <div className="grid gap-5 md:grid-cols-3">
          {proof.map((p, i) => (
            <Reveal key={p.value} delay={i * 110} className="h-full">
              <TiltCard className="h-full">
                <div className="h-full rounded-card border border-edge bg-surface p-7 shadow-md">
                  <p className={`text-6xl font-semibold tabular-nums ${p.color}`}>
                    <bdi dir="ltr"><CountUp to={p.value} suffix=" %" /></bdi>
                  </p>
                  <p className="mt-4 text-[15px] leading-relaxed text-muted">{p.label}</p>
                  <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <span className="block h-full rounded-full bg-gradient-to-r from-amber-300 to-rose-400" style={{ width: `${p.value}%` }} />
                  </div>
                </div>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===== APPEL À L'ACTION ===== */}
      <section className="mx-auto max-w-[1240px] px-5 pb-20">
        <Reveal>
          <div className="relative overflow-hidden rounded-card p-10 text-white shadow-lg md:p-14"
            style={{ backgroundImage: 'linear-gradient(115deg, #0f7a63 0%, #0d9488 55%, #f59e0b 120%)' }}>
            <div aria-hidden className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #fff 0 18px, transparent 18px 34px)', backgroundPositionY: '92%', backgroundSize: '100% 4px', backgroundRepeat: 'no-repeat' }} />
            <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{t('landingCtaTitle')}</h2>
                <p className="mt-3 text-lg text-white/85">{t('landingCtaBody')}</p>
              </div>
              <Link
                href="/register"
                className="rs-shine group inline-flex min-h-[56px] items-center gap-2 rounded-input bg-white px-8 text-base font-semibold text-[#10261e] shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
              >
                {t('navRegister')}
                <ArrowRight size={18} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1 [[dir=rtl]_&]:rotate-180" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
