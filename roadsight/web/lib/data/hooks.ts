'use client';

import { useMemo } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { dataService } from './service';
import { WINDOW_LIMIT } from '@/lib/metrics';
import type {
  AdminUser,
  Detection,
  DetectionQuery,
  ReviewItem,
  Segment,
  Stats,
  Usager,
} from '@/lib/types';

export const ADMIN_KEY_PREFIX = 'admin:';
const REVIEW_LIMIT = 50;
const WINDOW_DAYS = 60;
const DAY_MS = 86_400_000;

function isoDay(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * DAY_MS).toISOString().slice(0, 10);
}

export function useStats() {
  return useSWR<Stats>(`${ADMIN_KEY_PREFIX}stats`, () => dataService.getStats());
}

export function useReview() {
  return useSWR<ReviewItem[]>(`${ADMIN_KEY_PREFIX}review`, () => dataService.getReview(REVIEW_LIMIT));
}

/** The API has no time series, so charts are computed from this recent window. */
export function useDetectionWindow() {
  const dateMin = useMemo(() => isoDay(WINDOW_DAYS), []);
  return useSWR<Detection[]>(`${ADMIN_KEY_PREFIX}detections:${dateMin}`, () =>
    dataService.getDetections({ date_min: dateMin, limit: WINDOW_LIMIT }),
  );
}

export function useSegments(usager: Usager) {
  return useSWR<Segment[]>(`${ADMIN_KEY_PREFIX}segments:${usager}`, () => dataService.getSegments(usager));
}

export function useAllSegments() {
  const voiture = useSegments('voiture');
  const moto = useSegments('moto');
  const velo = useSegments('velo');
  const pieton = useSegments('pieton');
  const results = [voiture, moto, velo, pieton];
  return {
    data: { voiture: voiture.data, moto: moto.data, velo: velo.data, pieton: pieton.data },
    error: results.find((result) => result.error)?.error,
    isLoading: results.some((result) => result.isLoading),
    retry: () => Promise.all(results.map((result) => result.mutate())),
  };
}

export function useUsers() {
  return useSWR<AdminUser[]>(`${ADMIN_KEY_PREFIX}users`, () => dataService.getUsers());
}

export function useDetectionPreview(query: DetectionQuery) {
  const key = `${ADMIN_KEY_PREFIX}preview:${JSON.stringify(query)}`;
  return useSWR<Detection[]>(key, () => dataService.getDetections({ ...query, limit: 10 }));
}

/** Revalidates every admin query after a mutation so counts and queues stay consistent. */
export function useRevalidateAdmin() {
  const { mutate } = useSWRConfig();
  return () => mutate((key) => typeof key === 'string' && key.startsWith(ADMIN_KEY_PREFIX));
}

