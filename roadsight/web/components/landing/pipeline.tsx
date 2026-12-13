'use client';

import { useState, type KeyboardEvent } from 'react';
import { Icon } from '@/components/admin/ui/icon';
import { useLocale } from '@/lib/i18n/locale-provider';
import { landingCopy, type LandingCopy } from '@/lib/landing-copy';
import { cn } from '@/lib/utils';
import { Reveal, SectionHeading, useInView, useReducedMotion } from './motion';

const STEP_ICONS = ['photo_camera', 'neurology', 'pin_drop', 'task_alt'];

export function Pipeline() {
  const { locale } = useLocale();
  const copy = landingCopy(locale).how;
  const reduced = useReducedMotion();
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const autoplay = !paused && !reduced && inView;
  const current = copy.steps[step]!;

  function select(next: number) {
    setStep((next + copy.steps.length) % copy.steps.length);
  }

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    const forward = locale === 'ar' ? 'ArrowLeft' : 'ArrowRight';
    const back = locale === 'ar' ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === forward || event.key === back) {
      event.preventDefault();
      const next = (step + (event.key === forward ? 1 : -1) + copy.steps.length) % copy.steps.length;
      setStep(next);
      setPaused(true);
      document.getElementById(`step-tab-${next}`)?.focus();
    }
  }

  return (
    <section id="fonctionnement" aria-labelledby="how-title" className="scroll-mt-24 px-4 py-20 md:px-6 md:py-28">
      <div className="mx-auto flex max-w-7xl flex-col gap-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading id="how-title" eyebrow={copy.eyebrow} title={copy.title} lead={copy.lead} />
          <Reveal>
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              className="flex items-center gap-2 rounded-full border border-outline px-4 py-2 text-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high"
            >
              <Icon name={paused ? 'play_arrow' : 'pause'} size={20} />
              {paused ? copy.play : copy.pause}
            </button>
          </Reveal>
        </div>

        <div ref={ref} className="flex flex-col gap-6">
          <div role="tablist" aria-label={copy.eyebrow} className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {copy.steps.map((item, index) => {
              const selected = index === step;
              return (
                <button
                  key={item.name}
                  id={`step-tab-${index}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls="step-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => {
                    setStep(index);
                    setPaused(true);
                  }}
                  onKeyDown={onTabKey}
                  className={cn(
                    'relative flex flex-col items-start gap-3 overflow-hidden rounded-2xl border p-4 text-start transition-colors',
                    selected
                      ? 'border-primary bg-primary-container text-on-primary-container'
                      : 'border-outline bg-surface-container hover:bg-surface-container-high',
                  )}
                >
                  <span className="flex w-full items-center justify-between">
                    <Icon name={STEP_ICONS[index]!} size={24} className={selected ? '' : 'text-primary'} />
                    <span className="font-mono text-xs opacity-70">
                      {index + 1}/{copy.steps.length}
                    </span>
                  </span>
                  <span className="text-base font-semibold">{item.name}</span>
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-on-primary-container/10">
                    {selected ? (
                      <span
                        key={`${step}-${autoplay}`}
                        className={cn(
                          'block h-full origin-left bg-primary rtl:origin-right',
                          autoplay ? 'animate-rs-grow-x' : 'scale-x-100',
                        )}
                        style={{ animationPlayState: autoplay ? 'running' : 'paused' }}
                        onAnimationEnd={() => select(step + 1)}
                      />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            id="step-panel"
            role="tabpanel"
            aria-labelledby={`step-tab-${step}`}
            className="grid gap-6 rounded-[28px] border border-outline bg-surface-container p-5 md:p-8 lg:grid-cols-2 lg:gap-10"
          >
            <div key={`text-${step}`} className="animate-rs-rise flex flex-col justify-center gap-5">
              <h3 className="text-balance text-2xl font-bold tracking-tight md:text-3xl">{current.title}</h3>
              <p className="text-pretty leading-relaxed text-on-surface-variant">{current.body}</p>
              <ul className="flex flex-col gap-3">
                {current.points.map((point) => (
                  <li key={point} className="flex items-center gap-3 text-sm font-medium">
                    <span className="flex size-6 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
                      <Icon name="check" size={16} />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <div key={`visual-${step}`} className="animate-rs-rise" style={{ animationDelay: '120ms' }}>
              <StepVisual step={step} copy={copy} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex h-full min-h-72 flex-col gap-3 rounded-2xl bg-surface-container-low p-5', className)}>
      {children}
    </div>
  );
}

function StepVisual({ step, copy }: { step: number; copy: LandingCopy['how'] }) {
  const { locale } = useLocale();
  const hud = landingCopy(locale).hud;

  if (step === 0) {
    const rows = [
      { icon: 'photo_camera', label: copy.capture.camera, value: '1280×960 · 30 fps' },
      { icon: 'screen_lock_portrait', label: copy.capture.wake, value: 'Wake Lock' },
      { icon: 'satellite_alt', label: copy.capture.gps, value: '33.3549, 10.5055' },
      { icon: 'cloud_sync', label: copy.capture.queue, value: 'IndexedDB · 0' },
    ];
    return (
      <Panel>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">{copy.capture.session}</span>
          <span className="flex items-center gap-1.5 rounded-full bg-success-container px-2.5 py-1 text-xs font-semibold text-on-success-container">
            <span className="size-1.5 rounded-full bg-success" />
            {hud.live}
          </span>
        </div>
        <ul className="flex flex-col gap-2">
          {rows.map((row, index) => (
            <li
              key={row.label}
              className="animate-rs-rise flex items-center justify-between gap-3 rounded-xl bg-surface-container px-4 py-3"
              style={{ animationDelay: `${200 + index * 110}ms` }}
            >
              <span className="flex items-center gap-3 text-sm">
                <Icon name={row.icon} size={20} className="text-primary" />
                {row.label}
              </span>
              <span className="font-mono text-xs text-on-surface-variant" dir="ltr">
                {row.value}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    );
  }

  if (step === 1) {
    const outputs = [
      { name: hud.classes[0]!, value: 0.91 },
      { name: hud.classes[3]!, value: 0.88 },
      { name: hud.classes[2]!, value: 0.84 },
      { name: hud.classes[1]!, value: 0.77 },
      { name: hud.classes[4]!, value: 0.69 },
    ];
    return (
      <Panel>
        <span className="text-sm font-semibold">{copy.infer.title}</span>
        <ul className="flex flex-1 flex-col justify-center gap-3">
          {outputs.map((output, index) => (
            <li key={output.name} className="flex flex-col gap-1.5">
              <span className="flex justify-between text-sm">
                <span>{output.name}</span>
                <span className="font-mono text-on-surface-variant">{output.value.toFixed(2)}</span>
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-surface-container-high">
                <span
                  className="animate-rs-grow-x block h-full origin-left rounded-full bg-primary rtl:origin-right"
                  style={{ width: `${output.value * 100}%`, animationDuration: '0.9s', animationDelay: `${index * 90}ms` }}
                />
              </span>
            </li>
          ))}
        </ul>
        <p className="flex items-center gap-2 text-xs text-on-surface-variant">
          <Icon name="shield_lock" size={16} className="text-primary" />
          {copy.infer.local}
        </p>
      </Panel>
    );
  }

  if (step === 2) {
    const levels = [1, 1, 2, 2, 3, 4, 5, 4, 3, 2, 2, 1, 1, 2, 3, 3];
    return (
      <Panel>
        <span className="text-sm font-semibold">
          {copy.geo.segment} · RN1 · PK 467+400
        </span>
        <div className="flex flex-1 items-end gap-1.5" dir="ltr">
          {levels.map((level, index) => (
            <span
              key={index}
              className={cn(
                'animate-rs-bar-in flex-1 origin-bottom rounded-t-md',
                `bg-risk-${level}`,
                index === 6 && 'ring-2 ring-primary ring-offset-2 ring-offset-surface-container-low',
              )}
              style={{ height: `${20 + level * 15}%`, animationDelay: `${index * 40}ms` }}
            />
          ))}
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-surface-container px-4 py-3 text-sm">
          <Icon name="join" size={20} className="text-primary" />
          {copy.geo.merged}
        </div>
      </Panel>
    );
  }

  const queue = [
    { name: hud.classes[2]!, value: 0.52, pk: '471+200' },
    { name: hud.classes[4]!, value: 0.58, pk: '489+900' },
    { name: hud.classes[1]!, value: 0.63, pk: '455+300' },
  ];
  return (
    <Panel>
      <ul className="flex flex-col gap-2">
        {queue.map((item, index) => (
          <li
            key={item.pk}
            className="animate-rs-rise flex items-center justify-between gap-3 rounded-xl bg-surface-container px-4 py-3"
            style={{ animationDelay: `${index * 120}ms` }}
          >
            <span className="flex flex-col">
              <span className="text-sm font-semibold">{item.name}</span>
              <span className="font-mono text-xs text-on-surface-variant">
                RN1 · {item.pk} · {item.value.toFixed(2)}
              </span>
            </span>
            <span className="flex gap-1.5">
              <span className="rounded-full bg-success-container px-2.5 py-1 text-xs font-semibold text-on-success-container">
                {copy.decide.validate}
              </span>
              <span className="rounded-full bg-error-container px-2.5 py-1 text-xs font-semibold text-on-error-container">
                {copy.decide.reject}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center justify-between rounded-xl border border-dashed border-outline-strong px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-medium">
          <Icon name="download_done" size={20} className="text-primary" />
          {copy.decide.exportLabel}
        </span>
        <span className="font-mono text-xs text-on-surface-variant">.csv · .geojson</span>
      </div>
    </Panel>
  );
}
