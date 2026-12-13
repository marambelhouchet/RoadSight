'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}

/** Phones (below the sm breakpoint) get the read-only admin experience. */
export function useIsPhone(): boolean {
  return useMediaQuery('(max-width: 639px)');
}

export function useIsOnline(): boolean {
  const subscribe = useCallback((onChange: () => void) => {
    window.addEventListener('online', onChange);
    window.addEventListener('offline', onChange);
    return () => {
      window.removeEventListener('online', onChange);
      window.removeEventListener('offline', onChange);
    };
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}

/**
 * Animates a number from zero to its target once, on first load. Later updates
 * render directly. With reduced motion enabled the target is returned immediately.
 */
export function useCountUp(target: number | null, durationMs = 900): number | null {
  const reduceMotion = usePrefersReducedMotion();
  const [progress, setProgress] = useState(0);
  const hasTarget = target !== null;

  useEffect(() => {
    if (!hasTarget || reduceMotion) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const linear = Math.min(1, (now - start) / durationMs);
      setProgress(1 - (1 - linear) ** 3);
      if (linear < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [hasTarget, reduceMotion, durationMs]);

  if (target === null) return null;
  if (reduceMotion) return target;
  return target * progress;
}
