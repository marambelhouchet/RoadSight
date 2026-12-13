'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/admin/ui/icon';
import { useLocale } from '@/lib/i18n/locale-provider';
import { landingCopy } from '@/lib/landing-copy';
import { cn } from '@/lib/utils';
import { useReducedMotion } from './motion';

type Box = {
  classIndex: number;
  confidence: number;
  tone: 'risk-4' | 'risk-3' | 'risk-2';
  x: number;
  y: number;
  w: number;
  h: number;
};

/** Positions are percentages of the 16:9 road photo, placed on real features (lanes, guardrails, shoulder). */
const BOXES: Box[] = [
  { classIndex: 0, confidence: 0.91, tone: 'risk-4', x: 46.5, y: 66, w: 6.5, h: 6 },
  { classIndex: 2, confidence: 0.84, tone: 'risk-3', x: 54.8, y: 44, w: 4.4, h: 24 },
  { classIndex: 1, confidence: 0.77, tone: 'risk-2', x: 49.2, y: 50, w: 3.6, h: 7 },
  { classIndex: 3, confidence: 0.88, tone: 'risk-3', x: 38.6, y: 54, w: 5, h: 28 },
  { classIndex: 4, confidence: 0.69, tone: 'risk-2', x: 51, y: 80, w: 5.5, h: 7 },
];

const TONE: Record<Box['tone'], { border: string; chip: string; dot: string }> = {
  'risk-4': { border: 'border-risk-4', chip: 'bg-risk-4 text-on-scrim', dot: 'bg-risk-4' },
  'risk-3': { border: 'border-risk-3', chip: 'bg-risk-3 text-scrim', dot: 'bg-risk-3' },
  'risk-2': { border: 'border-risk-2', chip: 'bg-risk-2 text-scrim', dot: 'bg-risk-2' },
};

const START_PK_M = 467_380;

function formatPk(meters: number) {
  const km = Math.floor(meters / 1000);
  return `${km}+${String(Math.round(meters % 1000)).padStart(3, '0')}`;
}

export function DetectionHud() {
  const { locale } = useLocale();
  const copy = landingCopy(locale).hud;
  const reduced = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setTick((value) => value + 1), 1600);
    return () => window.clearInterval(id);
  }, [reduced]);

  const active = tick % BOXES.length;
  const visible = reduced ? BOXES.map((_, index) => index) : [active, (active + BOXES.length - 1) % BOXES.length];
  const speed = Math.round(72 + Math.sin(tick / 2) * 4);
  const pk = START_PK_M + tick * 32;
  const latency = 31 + Math.round((Math.sin(tick * 1.7) + 1) * 6);
  const lat = (33.3549 + tick * 0.00021).toFixed(5);
  const lon = (10.5055 + tick * 0.00012).toFixed(5);
  const number = new Intl.NumberFormat(locale === 'ar' ? 'ar-TN' : 'fr-FR');

  const feed = Array.from({ length: 4 }, (_, offset) => {
    const step = Math.max(tick - offset, 0);
    const box = BOXES[step % BOXES.length]!;
    return { key: step - offset * 1000, box, pk: START_PK_M + step * 32, fresh: offset === 0 && !reduced };
  }).filter((_, offset) => offset <= tick || reduced);

  return (
    <figure className="relative overflow-hidden rounded-[28px] border border-outline bg-scrim shadow-2xl shadow-scrim/20">
      <figcaption className="sr-only">{copy.label}</figcaption>

      <div className="relative aspect-video w-full" dir="ltr">
        <Image
          src="/images/hero-road.png"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 58vw, 100vw"
          className="object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-scrim/70 via-transparent to-scrim/30" />

        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[10%]">
          <div className="animate-rs-scan h-px w-full bg-on-scrim/70 shadow-[0_0_24px_4px] shadow-on-scrim/40" />
        </div>

        <div aria-hidden="true" className="absolute inset-0">
          {visible.map((index, order) => {
            const box = BOXES[index]!;
            const tone = TONE[box.tone];
            return (
              <div
                key={`${index}-${reduced ? 'static' : tick - order}`}
                className={cn(
                  'animate-rs-box-in absolute rounded-md border-2 transition-opacity duration-700',
                  tone.border,
                  order === 1 && !reduced && 'opacity-40',
                )}
                style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%` }}
              >
                <span
                  className={cn(
                    'absolute -top-6 left-0 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold md:text-xs',
                    tone.chip,
                  )}
                >
                  {copy.classes[box.classIndex]} {box.confidence.toFixed(2)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="absolute start-3 top-3 flex items-center gap-2 rounded-full bg-scrim/70 px-3 py-1.5 text-xs font-semibold text-on-scrim backdrop-blur-md md:start-4 md:top-4">
          <span className="relative flex size-2">
            <span className="animate-rs-pulse-ring absolute inset-0 rounded-full bg-risk-4" />
            <span className="relative size-2 rounded-full bg-risk-4" />
          </span>
          {copy.live}
        </div>
        <div className="absolute end-3 top-3 hidden items-center gap-1.5 rounded-full bg-scrim/70 px-3 py-1.5 font-mono text-xs text-on-scrim backdrop-blur-md sm:flex md:end-4 md:top-4">
          <Icon name="memory" size={16} />
          {copy.model} · YOLO/ONNX
        </div>

        <ol
          aria-hidden="true"
          className="absolute bottom-3 end-3 hidden w-56 flex-col gap-1.5 md:flex"
        >
          {feed.map((item) => (
            <li
              key={item.key}
              className={cn(
                'flex items-center justify-between gap-2 rounded-lg bg-scrim/75 px-2.5 py-1.5 text-xs text-on-scrim backdrop-blur-md',
                item.fresh && 'animate-rs-rise',
              )}
            >
              <span className="flex items-center gap-2">
                <span className={cn('size-1.5 rounded-full', TONE[item.box.tone].dot)} />
                {copy.classes[item.box.classIndex]}
              </span>
              <span className="font-mono text-on-scrim-variant">{formatPk(item.pk)}</span>
            </li>
          ))}
        </ol>
      </div>

      <dl className="grid grid-cols-2 gap-px bg-on-scrim/10 sm:grid-cols-4">
        {[
          { label: copy.speed, value: `${number.format(speed)} km/h`, icon: 'speed' },
          { label: copy.pk, value: `RN1 · ${formatPk(pk)}`, icon: 'signpost' },
          { label: copy.gps, value: `${lat}, ${lon}`, icon: 'my_location' },
          { label: copy.latency, value: `${number.format(latency)} ms`, icon: 'bolt' },
        ].map((item) => (
          <div key={item.label} className="flex flex-col gap-1 bg-scrim px-4 py-3">
            <dt className="flex items-center gap-1.5 text-xs text-on-scrim-variant">
              <Icon name={item.icon} size={16} />
              {item.label}
            </dt>
            <dd className="truncate font-mono text-sm font-medium text-on-scrim" dir="ltr">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
