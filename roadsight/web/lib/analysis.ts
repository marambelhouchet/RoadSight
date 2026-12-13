import { DAY_MS } from '@/lib/metrics';
import type { Detection, HazardClass, Route } from '@/lib/types';

export type PeriodPreset = '7' | '30' | '90' | 'all' | 'custom';
export type Granularity = 'day' | 'week' | 'month';

export type AnalysisFilters = {
  period: PeriodPreset;
  from: string;
  to: string;
  granularity: Granularity;
  route: Route | 'all';
  classe: HazardClass | 'all';
};

export type TimeRange = { from: number; to: number };

export type SeverityPoint = { start: number; elevee: number; moyenne: number; faible: number; total: number };

export const DEFAULT_FILTERS: AnalysisFilters = {
  period: '30',
  from: '',
  to: '',
  granularity: 'day',
  route: 'all',
  classe: 'all',
};

// Africa/Tunis is UTC+1 all year, so bucket boundaries use a fixed offset.
const TUNIS_OFFSET_MS = 3_600_000;

export function resolveRange(filters: AnalysisFilters, detections: Detection[], now: number): TimeRange {
  if (filters.period === 'custom' && filters.from && filters.to) {
    const from = Date.parse(`${filters.from}T00:00:00+01:00`);
    const to = Date.parse(`${filters.to}T23:59:59.999+01:00`);
    if (!Number.isNaN(from) && !Number.isNaN(to) && from <= to) return { from, to };
  }
  if (filters.period === 'all') {
    const times = detections.map((d) => Date.parse(d.horodatage));
    if (times.length === 0) return { from: now, to: now };
    return { from: Math.min(...times), to: Math.max(...times) };
  }
  const days = filters.period === 'custom' ? 30 : Number(filters.period);
  return { from: now - days * DAY_MS, to: now };
}

export function filterDetections(detections: Detection[], filters: AnalysisFilters, range: TimeRange): Detection[] {
  return detections.filter((d) => {
    const time = Date.parse(d.horodatage);
    if (time < range.from || time > range.to) return false;
    if (filters.route !== 'all' && d.route !== filters.route) return false;
    if (filters.classe !== 'all' && d.classe !== filters.classe) return false;
    return true;
  });
}

export function bucketStart(time: number, granularity: Granularity): number {
  const local = time + TUNIS_OFFSET_MS;
  const dayIndex = Math.floor(local / DAY_MS);
  if (granularity === 'day') return dayIndex * DAY_MS - TUNIS_OFFSET_MS;
  if (granularity === 'week') {
    // 1970-01-01 was a Thursday; (dayIndex + 3) % 7 gives Monday = 0.
    const weekday = (dayIndex + 3) % 7;
    return (dayIndex - weekday) * DAY_MS - TUNIS_OFFSET_MS;
  }
  const date = new Date(local);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1) - TUNIS_OFFSET_MS;
}

function nextBucketStart(start: number, granularity: Granularity): number {
  if (granularity === 'day') return start + DAY_MS;
  if (granularity === 'week') return start + 7 * DAY_MS;
  const date = new Date(start + TUNIS_OFFSET_MS);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) - TUNIS_OFFSET_MS;
}

export function severitySeries(detections: Detection[], range: TimeRange, granularity: Granularity): SeverityPoint[] {
  const points: SeverityPoint[] = [];
  const byStart = new Map<number, SeverityPoint>();

  for (
    let start = bucketStart(range.from, granularity);
    start <= range.to;
    start = nextBucketStart(start, granularity)
  ) {
    const point: SeverityPoint = { start, elevee: 0, moyenne: 0, faible: 0, total: 0 };
    points.push(point);
    byStart.set(start, point);
  }

  for (const detection of detections) {
    const point = byStart.get(bucketStart(Date.parse(detection.horodatage), granularity));
    if (!point) continue;
    point[detection.gravite] += 1;
    point.total += 1;
  }

  return points;
}
