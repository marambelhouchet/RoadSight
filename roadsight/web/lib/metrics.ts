import {
  HAZARD_CLASSES,
  ROUTES,
  SEVERITIES,
  USAGERS,
  type Detection,
  type HazardClass,
  type Route,
  type Segment,
  type Severity,
  type Stats,
  type Usager,
} from '@/lib/types';
import { createFormatters } from '@/lib/i18n/locale';

export const DAY_MS = 86_400_000;
export const WINDOW_LIMIT = 1000;
export const CONFIDENCE_TARGET = 0.8;
export const REVIEW_ALERT_THRESHOLD = 500;
export const VALIDATION_ALERT_THRESHOLD = 0.6;

export type ConfidenceBand = 'validated' | 'check' | 'manual';

export function confidenceBand(confidence: number): ConfidenceBand {
  if (confidence >= 0.8) return 'validated';
  if (confidence >= 0.6) return 'check';
  return 'manual';
}

export function ratio(part: number, whole: number): number | null {
  return whole > 0 ? part / whole : null;
}

export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function validationRates(stats: Stats) {
  const decided = stats.valides + stats.rejetes;
  return {
    validation: ratio(stats.valides, decided),
    rejection: ratio(stats.rejetes, decided),
  };
}

export function inWindow(detections: Detection[], days: number, now: number): Detection[] {
  const from = now - days * DAY_MS;
  return detections.filter((d) => Date.parse(d.horodatage) >= from);
}

/** A delta needs both periods to be fully covered by the fetched window. */
export function confidenceDelta(detections: Detection[], now: number): number | null {
  const current = inWindow(detections, 30, now);
  const previous = detections.filter((d) => {
    const time = Date.parse(d.horodatage);
    return time < now - 30 * DAY_MS && time >= now - 60 * DAY_MS;
  });
  const oldest = detections[detections.length - 1];
  if (!oldest) return null;
  const coversPrevious =
    detections.length < WINDOW_LIMIT || Date.parse(oldest.horodatage) <= now - 60 * DAY_MS;
  if (!coversPrevious || current.length < 30 || previous.length < 30) return null;
  const currentMean = mean(current.map((d) => d.confiance));
  const previousMean = mean(previous.map((d) => d.confiance));
  if (currentMean === null || previousMean === null) return null;
  return currentMean - previousMean;
}

export type DailyPoint = { key: string; time: number } & Record<Severity | 'total', number>;

export function dailySeries(detections: Detection[], now: number, days = 30): DailyPoint[] {
  const { dayKey } = createFormatters('fr');
  const points = new Map<string, DailyPoint>();
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const time = now - offset * DAY_MS;
    const key = dayKey(time);
    points.set(key, { key, time, elevee: 0, moyenne: 0, faible: 0, total: 0 });
  }
  for (const detection of detections) {
    const point = points.get(dayKey(Date.parse(detection.horodatage)));
    if (!point) continue;
    point[detection.gravite] += 1;
    point.total += 1;
  }
  return [...points.values()];
}

export type HistogramBin = { from: number; count: number; band: ConfidenceBand };

export function confidenceHistogram(detections: Detection[]): HistogramBin[] {
  const bins: HistogramBin[] = Array.from({ length: 20 }, (_, index) => {
    const from = index / 20;
    return { from, count: 0, band: confidenceBand(from) };
  });
  for (const detection of detections) {
    const index = Math.min(19, Math.floor(detection.confiance * 20));
    bins[index].count += 1;
  }
  return bins;
}

export type HazardRow = { classe: HazardClass; counts: Record<Route, number>; total: number; shares: Record<Route, number | null> };

export function hazardMatrix(detections: Detection[]): HazardRow[] {
  return HAZARD_CLASSES.map((classe) => {
    const counts = Object.fromEntries(ROUTES.map((route) => [route, 0])) as Record<Route, number>;
    for (const detection of detections) {
      if (detection.classe === classe) counts[detection.route] += 1;
    }
    const total = ROUTES.reduce((sum, route) => sum + counts[route], 0);
    const shares = Object.fromEntries(ROUTES.map((route) => [route, ratio(counts[route], total)])) as Record<
      Route,
      number | null
    >;
    return { classe, counts, total, shares };
  });
}

export type StarRow = { usager: Usager; counts: number[]; evaluated: number; shares: number[] };

export function starDistribution(segmentsByUsager: Record<Usager, Segment[] | undefined>): StarRow[] {
  return USAGERS.map((usager) => {
    const counts = [0, 0, 0, 0, 0];
    for (const segment of segmentsByUsager[usager] ?? []) {
      if (segment.etoiles !== null) counts[segment.etoiles - 1] += 1;
    }
    const evaluated = counts.reduce((sum, value) => sum + value, 0);
    return { usager, counts, evaluated, shares: counts.map((count) => (evaluated > 0 ? count / evaluated : 0)) };
  });
}

export function evaluatedCount(segments: Segment[] | undefined): { evaluated: number; total: number } | null {
  if (!segments) return null;
  return { evaluated: segments.filter((s) => s.etoiles !== null).length, total: segments.length };
}

export type PriorityRow = { segment: Segment; hazardCount: number; dominant: HazardClass };

export function priorityRows(segments: Segment[], detections: Detection[], limit = 10): PriorityRow[] {
  const rows: PriorityRow[] = [];
  for (const segment of segments) {
    if (segment.etoiles === null) continue;
    const related = detections.filter(
      (d) => d.route === segment.route && d.pk >= segment.pk_debut && d.pk < segment.pk_fin,
    );
    if (related.length === 0) continue;
    const counts = new Map<HazardClass, number>();
    for (const detection of related) {
      counts.set(detection.classe, (counts.get(detection.classe) ?? 0) + 1);
    }
    const dominant = HAZARD_CLASSES.reduce((best, classe) =>
      (counts.get(classe) ?? 0) > (counts.get(best) ?? 0) ? classe : best,
    );
    rows.push({ segment, hazardCount: related.length, dominant });
  }
  return rows
    .sort((a, b) => (a.segment.etoiles ?? 0) - (b.segment.etoiles ?? 0) || b.hazardCount - a.hazardCount)
    .slice(0, limit);
}

export function validatedHotspots(detections: Detection[], now: number): Detection[] {
  return inWindow(detections, 30, now).filter((d) => d.statut === 'valide');
}

export function severityTotals(detections: Detection[]): Record<Severity, number> {
  const totals = { elevee: 0, moyenne: 0, faible: 0 } as Record<Severity, number>;
  for (const detection of detections) totals[detection.gravite] += 1;
  return totals;
}

export const SEVERITY_ORDER: readonly Severity[] = SEVERITIES;
