'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeReduced(callback: () => void) {
  const media = window.matchMedia(REDUCED_QUERY);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/** Becomes true once the element enters the viewport, then stays true. */
export function useInView<T extends Element>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || inView) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -8% 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [inView, threshold]);

  return [ref, inView] as const;
}

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const [ref, inView] = useInView<HTMLDivElement>(0.15);
  return (
    <div
      ref={ref}
      data-reveal={inView ? 'shown' : 'hidden'}
      style={{ ['--reveal-delay' as string]: `${delay}ms` }}
      className={cn(className)}
    >
      {children}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  id,
  align = 'start',
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  id: string;
  align?: 'start' | 'center';
}) {
  return (
    <Reveal
      className={cn(
        'flex max-w-3xl flex-col gap-4',
        align === 'center' && 'mx-auto items-center text-center',
      )}
    >
      <p className="type-label text-primary">{eyebrow}</p>
      <h2 id={id} className="text-balance text-3xl font-bold leading-tight tracking-tight md:text-5xl">
        {title}
      </h2>
      {lead ? (
        <p className="text-pretty text-base leading-relaxed text-on-surface-variant md:text-lg">{lead}</p>
      ) : null}
    </Reveal>
  );
}
